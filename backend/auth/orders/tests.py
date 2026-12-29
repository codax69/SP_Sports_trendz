import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.core import mail
from django.core.management import call_command
from django.test import TestCase, override_settings
from django.utils import timezone
from rest_framework.test import APIClient

from accounts.models import Address, User
from catalog.models import Category, Product, ProductVariant
from orders.models import Order
from payments.models import Payment, WebhookEvent

SECRET = 'test_razorpay_secret'
WEBHOOK_SECRET = 'test_webhook_secret'


def sign(payload, secret):
    return hmac.new(secret.encode(), payload.encode(), hashlib.sha256).hexdigest()


@override_settings(
    RAZORPAY_KEY_ID='rzp_test_key',
    RAZORPAY_KEY_SECRET=SECRET,
    RAZORPAY_WEBHOOK_SECRET=WEBHOOK_SECRET,
    EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend',
)
class OrderFlowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = self._make_user('buyer@example.com')
        self.address = Address.objects.create(
            user=self.user, name='Buyer', phone='9999999999', address='1 Main St',
            city='Pune', state='MH', pincode='411001', country='India',
        )
        cat = Category.objects.create(name='Apparel', slug='apparel')
        self.product = Product.objects.create(
            category=cat, name='Jacket', slug='jacket', base_price=Decimal('1000.00')
        )
        self.variant = ProductVariant.objects.create(
            product=self.product, size='L', color='Black', sku='JKT-L-BLK', stock_quantity=1
        )
        self.client.force_authenticate(self.user)

    def _make_user(self, email):
        return User.objects.create_user(
            username=email, email=email, full_name='Buyer', password='StrongPass123!'
        )

    def _add_to_cart(self, user, client, quantity=1):
        client.force_authenticate(user)
        return client.post(
            '/api/v1/cart/items/',
            {'variant_id': self.variant.pk, 'quantity': quantity},
            format='json',
        )

    def test_cod_reserves_stock_confirms_clears_cart_and_is_idempotent(self):
        self.assertEqual(self._add_to_cart(self.user, self.client).status_code, 201)
        preview = self.client.post('/api/v1/checkout/preview/', {'address_id': self.address.pk}, format='json')
        self.assertEqual(preview.status_code, 200)
        self.assertEqual(Decimal(preview.data['total_amount']), Decimal('1000.00'))

        body = {'address_id': self.address.pk, 'payment_method': 'cod', 'idempotency_key': ' idem-1 '}
        with self.captureOnCommitCallbacks(execute=True):
            first = self.client.post('/api/v1/orders/', body, format='json')
        self.assertEqual(first.status_code, 201)
        self.assertEqual(first.data['order_status'], 'confirmed')
        self.assertEqual(first.data['payment_status'], 'cod_pending')
        self.assertEqual(Decimal(first.data['total_amount']), Decimal('1000.00'))

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 0)
        self.assertEqual(self.client.get('/api/v1/cart/').data['item_count'], 0)
        self.assertEqual(len(mail.outbox), 1)

        second = self.client.post('/api/v1/orders/', body, format='json')
        self.assertEqual(second.status_code, 200)
        self.assertEqual(second.data['order_number'], first.data['order_number'])
        self.assertEqual(Order.objects.count(), 1)

    def test_two_buyers_cannot_buy_last_item(self):
        other = self._make_user('buyer2@example.com')
        other_client = APIClient()
        self.assertEqual(self._add_to_cart(self.user, self.client).status_code, 201)
        self.assertEqual(self._add_to_cart(other, other_client).status_code, 201)

        first = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'cod',
        }, format='json')
        self.assertEqual(first.status_code, 201)

        other_address = Address.objects.create(
            user=other, name='Buyer 2', phone='9999999998', address='2 Main St',
            city='Pune', state='MH', pincode='411001', country='India',
        )
        second = other_client.post('/api/v1/orders/', {
            'address_id': other_address.pk, 'payment_method': 'cod',
        }, format='json')
        self.assertEqual(second.status_code, 400)
        self.assertEqual(Order.objects.count(), 1)

    def test_cancel_restores_stock_exactly_once(self):
        self.variant.stock_quantity = 3
        self.variant.save()
        self._add_to_cart(self.user, self.client, quantity=2)
        order = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'cod',
        }, format='json').data['order_number']

        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 1)

        cancelled = self.client.post(f'/api/v1/orders/{order}/cancel/', {}, format='json')
        self.assertEqual(cancelled.status_code, 200)
        self.assertEqual(cancelled.data['order_status'], 'cancelled')
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 3)

        again = self.client.post(f'/api/v1/orders/{order}/cancel/', {}, format='json')
        self.assertEqual(again.status_code, 400)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 3)

    def test_expired_unpaid_order_command_restores_stock_once(self):
        self._add_to_cart(self.user, self.client)
        order_data = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'razorpay',
        }, format='json').data
        order = Order.objects.get(order_number=order_data['order_number'])
        order.expires_at = timezone.now() - timezone.timedelta(minutes=1)
        order.save(update_fields=['expires_at'])

        call_command('expire_orders')
        order.refresh_from_db()
        self.variant.refresh_from_db()
        self.assertEqual(order.order_status, 'cancelled')
        self.assertTrue(order.stock_restored)
        self.assertEqual(self.variant.stock_quantity, 1)

        call_command('expire_orders')
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 1)

    def test_user_cannot_read_another_users_order(self):
        self._add_to_cart(self.user, self.client)
        order_number = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'cod',
        }, format='json').data['order_number']

        other = APIClient()
        other.force_authenticate(self._make_user('stranger@example.com'))
        self.assertEqual(other.get(f'/api/v1/orders/{order_number}/').status_code, 404)
        self.assertEqual(other.get('/api/v1/orders/').data['count'], 0)

    def test_razorpay_verify_idempotent_and_webhook_duplicate_ignored(self):
        self._add_to_cart(self.user, self.client)
        order_number = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'razorpay',
        }, format='json').data['order_number']

        post_response = MagicMock()
        post_response.json.return_value = {'id': 'order_fake_1'}
        get_response = MagicMock()
        get_response.json.return_value = {
            'status': 'captured', 'order_id': 'order_fake_1', 'amount': 100000,
        }
        with patch('payments.services.requests.post', return_value=post_response), \
             patch('payments.services.requests.get', return_value=get_response):
            gateway_order = self.client.post('/api/v1/payments/create-order/', {
                'order_number': order_number,
            }, format='json')
            self.assertEqual(gateway_order.status_code, 200)
            gw_order_id = gateway_order.data['gateway_order_id']
            reused = self.client.post('/api/v1/payments/create-order/', {'order_number': order_number}, format='json')
            self.assertEqual(reused.data['gateway_order_id'], gw_order_id)

            gw_payment_id = 'pay_test_123'
            signature = sign(f'{gw_order_id}|{gw_payment_id}', SECRET)
            verify_body = {
                'order_number': order_number,
                'gateway_order_id': gw_order_id,
                'gateway_payment_id': gw_payment_id,
                'signature': signature,
            }
            bad = self.client.post('/api/v1/payments/verify/', {**verify_body, 'signature': 'bad'}, format='json')
            self.assertEqual(bad.status_code, 400)

            with self.captureOnCommitCallbacks(execute=True):
                ok = self.client.post('/api/v1/payments/verify/', verify_body, format='json')
            self.assertEqual(ok.status_code, 200)
            self.assertTrue(ok.data['payment_confirmed'])
            self.assertEqual(ok.data['order_status'], 'confirmed')
            self.assertEqual(self.client.get('/api/v1/cart/').data['item_count'], 0)
            self.assertEqual(len(mail.outbox), 1)

            again = self.client.post('/api/v1/payments/verify/', verify_body, format='json')
            self.assertEqual(again.status_code, 200)
            self.assertEqual(Payment.objects.filter(gateway_payment_id=gw_payment_id).count(), 1)
            self.assertEqual(len(mail.outbox), 1)

            event = {
                'id': 'evt_test_1', 'event': 'payment.captured',
                'payload': {'payment': {'entity': {
                    'id': 'pay_webhook_1', 'order_id': gw_order_id,
                    'amount': 100000, 'status': 'captured',
                }}},
            }
            webhook_client = APIClient()
            raw = json.dumps(event)
            bad_wh = webhook_client.post(
                '/api/v1/payments/webhook/', data=raw, content_type='application/json',
                HTTP_X_RAZORPAY_SIGNATURE='invalid',
            )
            self.assertEqual(bad_wh.status_code, 400)
            wh = webhook_client.post(
                '/api/v1/payments/webhook/', data=raw, content_type='application/json',
                HTTP_X_RAZORPAY_SIGNATURE=sign(raw, WEBHOOK_SECRET),
            )
            self.assertEqual(wh.status_code, 200)
            self.assertEqual(wh.data['status'], 'processed')
            duplicate = webhook_client.post(
                '/api/v1/payments/webhook/', data=raw, content_type='application/json',
                HTTP_X_RAZORPAY_SIGNATURE=sign(raw, WEBHOOK_SECRET),
            )
            self.assertEqual(duplicate.data['status'], 'ignored')
            self.assertEqual(WebhookEvent.objects.count(), 1)

    def test_late_payment_after_cancellation_flags_refund_required(self):
        self._add_to_cart(self.user, self.client)
        order_number = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'razorpay',
        }, format='json').data['order_number']
        post_response = MagicMock()
        post_response.json.return_value = {'id': 'order_fake_2'}
        with patch('payments.services.requests.post', return_value=post_response):
            gw_order_id = self.client.post('/api/v1/payments/create-order/', {
                'order_number': order_number,
            }, format='json').data['gateway_order_id']

        with self.captureOnCommitCallbacks(execute=True):
            cancelled = self.client.post(f'/api/v1/orders/{order_number}/cancel/', {}, format='json')
        self.assertEqual(cancelled.status_code, 200)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 1)

        from payments.services import capture_payment
        order = Order.objects.get(order_number=order_number)
        capture_payment(order, gw_order_id, 'pay_late_1', order.total_amount)
        order.refresh_from_db()
        self.assertEqual(order.payment_status, 'refund_required')
        self.assertEqual(order.order_status, 'cancelled')

    def test_checkout_preview_validation_and_empty_cart(self):
        missing = self.client.post('/api/v1/checkout/preview/', {'address_id': 99999}, format='json')
        self.assertEqual(missing.status_code, 400)
        self.assertIn('address_id', missing.data)

        invalid = self.client.post('/api/v1/checkout/preview/', {'address_id': 'abc'}, format='json')
        self.assertEqual(invalid.status_code, 400)

        empty = self.client.post('/api/v1/checkout/preview/', {'address_id': self.address.pk}, format='json')
        self.assertEqual(empty.status_code, 400)
        self.assertIn('cart', empty.data)

    def test_orders_list_detail_and_validation(self):
        self._add_to_cart(self.user, self.client)
        created = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'cod',
        }, format='json')
        self.assertEqual(created.status_code, 201)
        order_number = created.data['order_number']

        listed = self.client.get('/api/v1/orders/')
        self.assertEqual(listed.status_code, 200)
        self.assertEqual(listed.data['count'], 1)
        self.assertEqual(listed.data['results'][0]['order_number'], order_number)

        detail = self.client.get(f'/api/v1/orders/{order_number}/')
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(len(detail.data['items']), 1)
        self.assertEqual(Decimal(detail.data['items'][0]['unit_price']), Decimal('1000.00'))

        self.assertEqual(self.client.get('/api/v1/orders/NO-SUCH-ORDER/').status_code, 404)

        invalid_method = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'bitcoin',
        }, format='json')
        self.assertEqual(invalid_method.status_code, 400)
        self.assertIn('payment_method', invalid_method.data)

        invalid_address = self.client.post('/api/v1/orders/', {
            'address_id': 99999, 'payment_method': 'cod',
        }, format='json')
        self.assertEqual(invalid_address.status_code, 400)
        self.assertIn('address_id', invalid_address.data)

    def test_cancel_rejects_non_cancellable_status(self):
        self._add_to_cart(self.user, self.client)
        order_number = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': 'cod',
        }, format='json').data['order_number']
        order = Order.objects.get(order_number=order_number)
        order.order_status = Order.OrderStatus.SHIPPED
        order.save(update_fields=['order_status'])

        res = self.client.post(f'/api/v1/orders/{order_number}/cancel/', {}, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertEqual(self.client.post('/api/v1/orders/NO-SUCH-ORDER/cancel/', {}, format='json').status_code, 404)

    def test_order_and_checkout_endpoints_require_authentication(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post('/api/v1/checkout/preview/', {'address_id': 1}, format='json').status_code, 401)
        self.assertEqual(self.client.get('/api/v1/orders/').status_code, 401)
        self.assertEqual(self.client.post('/api/v1/orders/', {}, format='json').status_code, 401)

    def test_idempotency_key_length_validation(self):
        self._add_to_cart(self.user, self.client)
        res = self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk,
            'payment_method': 'cod',
            'idempotency_key': 'x' * 121,
        }, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('idempotency_key', res.data)
