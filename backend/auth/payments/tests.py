import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import MagicMock, patch

from django.test import TestCase, override_settings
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
class PaymentApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='pay@example.com', email='pay@example.com',
            full_name='Pay User', password='StrongPass123!',
        )
        self.address = Address.objects.create(
            user=self.user, name='Pay User', phone='9999999999', address='1 Main St',
            city='Pune', state='MH', pincode='411001', country='India',
        )
        cat = Category.objects.create(name='Apparel', slug='apparel')
        product = Product.objects.create(
            category=cat, name='Jersey', slug='jersey', base_price=Decimal('500.00')
        )
        self.variant = ProductVariant.objects.create(
            product=product, size='M', color='Red', sku='JSY-M-RED', stock_quantity=3
        )
        self.client.force_authenticate(self.user)

    def _create_order(self, payment_method='razorpay'):
        self.client.post('/api/v1/cart/items/', {
            'variant_id': self.variant.pk, 'quantity': 1,
        }, format='json')
        return self.client.post('/api/v1/orders/', {
            'address_id': self.address.pk, 'payment_method': payment_method,
        }, format='json').data

    def _mock_gateway(self, status='captured', gateway_order_id='order_fake_1'):
        post_response = MagicMock()
        post_response.json.return_value = {'id': gateway_order_id}
        get_response = MagicMock()
        get_response.json.return_value = {
            'status': status, 'order_id': gateway_order_id, 'amount': 50000,
        }
        return (
            patch('payments.services.requests.post', return_value=post_response),
            patch('payments.services.requests.get', return_value=get_response),
        )

    def test_create_order_api_reuses_gateway_order_and_validates_state(self):
        order = self._create_order()
        post_patch, get_patch = self._mock_gateway()
        with post_patch, get_patch:
            res = self.client.post('/api/v1/payments/create-order/', {
                'order_number': order['order_number'],
            }, format='json')
            self.assertEqual(res.status_code, 200)
            self.assertEqual(res.data['gateway_order_id'], 'order_fake_1')
            self.assertEqual(res.data['amount'], 50000)
            self.assertEqual(res.data['currency'], 'INR')
            self.assertEqual(res.data['key_id'], 'rzp_test_key')

            reused = self.client.post('/api/v1/payments/create-order/', {
                'order_number': order['order_number'],
            }, format='json')
            self.assertEqual(reused.data['gateway_order_id'], 'order_fake_1')
            self.assertEqual(Payment.objects.count(), 1)

        self.assertEqual(self.client.post('/api/v1/payments/create-order/', {
            'order_number': 'UNKNOWN',
        }, format='json').status_code, 404)

        cod = self._create_order('cod')
        cod_res = self.client.post('/api/v1/payments/create-order/', {
            'order_number': cod['order_number'],
        }, format='json')
        self.assertEqual(cod_res.status_code, 400)

        cancelled_number = order['order_number']
        self.client.post(f'/api/v1/orders/{cancelled_number}/cancel/', {}, format='json')
        cancelled_res = self.client.post('/api/v1/payments/create-order/', {
            'order_number': cancelled_number,
        }, format='json')
        self.assertEqual(cancelled_res.status_code, 400)

    def test_create_order_api_requires_authentication_and_scopes_orders(self):
        order = self._create_order()
        other = APIClient()
        other.force_authenticate(User.objects.create_user(
            username='other@example.com', email='other@example.com',
            full_name='Other', password='StrongPass123!',
        ))
        self.assertEqual(other.post('/api/v1/payments/create-order/', {
            'order_number': order['order_number'],
        }, format='json').status_code, 404)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.post('/api/v1/payments/create-order/', {}, format='json').status_code, 401)

    def test_verify_api_validates_signature_gateway_order_and_capture_status(self):
        order = self._create_order()
        post_patch, get_patch = self._mock_gateway()
        with post_patch, get_patch:
            gateway_order_id = self.client.post('/api/v1/payments/create-order/', {
                'order_number': order['order_number'],
            }, format='json').data['gateway_order_id']
            self.assertEqual(self.client.post('/api/v1/payments/verify/', {
                'order_number': order['order_number'],
                'gateway_order_id': gateway_order_id,
                'gateway_payment_id': 'pay_1',
                'signature': sign(f'{gateway_order_id}|pay_1', 'wrong-secret'),
            }, format='json').status_code, 400)

            self.assertEqual(self.client.post('/api/v1/payments/verify/', {
                'order_number': order['order_number'],
                'gateway_order_id': 'order_wrong',
                'gateway_payment_id': 'pay_1',
                'signature': sign('order_wrong|pay_1', SECRET),
            }, format='json').status_code, 400)

            uncaptured, pending_patch = self._mock_gateway(status='authorized')
            with pending_patch:
                self.assertEqual(self.client.post('/api/v1/payments/verify/', {
                    'order_number': order['order_number'],
                    'gateway_order_id': gateway_order_id,
                    'gateway_payment_id': 'pay_1',
                    'signature': sign(f'{gateway_order_id}|pay_1', SECRET),
                }, format='json').status_code, 400)

            verified = self.client.post('/api/v1/payments/verify/', {
                'order_number': order['order_number'],
                'gateway_order_id': gateway_order_id,
                'gateway_payment_id': 'pay_1',
                'signature': sign(f'{gateway_order_id}|pay_1', SECRET),
            }, format='json')
            self.assertEqual(verified.status_code, 200)
            self.assertTrue(verified.data['payment_confirmed'])
            self.assertEqual(Order.objects.get(order_number=order['order_number']).payment_status, 'paid')

    def test_webhook_handles_payment_failed_order_paid_refund_and_validation(self):
        order = self._create_order()
        post_patch, get_patch = self._mock_gateway()
        with post_patch:
            gateway_order_id = self.client.post('/api/v1/payments/create-order/', {
                'order_number': order['order_number'],
            }, format='json').data['gateway_order_id']

        webhook = APIClient()
        event_id = 0

        def send_event(event_type, entity, event_key='payment', amount=50000):
            nonlocal event_id
            event_id += 1
            body = json.dumps({
                'id': f'evt_{event_id}',
                'event': event_type,
                'payload': {event_key: {'entity': entity}},
            })
            return webhook.post(
                '/api/v1/payments/webhook/', data=body, content_type='application/json',
                HTTP_X_RAZORPAY_SIGNATURE=sign(body, WEBHOOK_SECRET),
            )

        self.assertEqual(send_event('payment.failed', {
            'id': 'pay_fail_1', 'order_id': gateway_order_id,
            'amount': 50000, 'status': 'failed',
        }).status_code, 200)
        db_order = Order.objects.get(order_number=order['order_number'])
        self.assertEqual(db_order.payment_status, 'failed')

        with get_patch:
            captured = send_event('payment.captured', {
                'id': 'pay_cap_1', 'order_id': gateway_order_id,
                'amount': 50000, 'status': 'captured',
            })
        self.assertEqual(captured.status_code, 200)
        db_order.refresh_from_db()
        self.assertEqual(db_order.payment_status, 'paid')
        self.assertEqual(db_order.order_status, 'confirmed')

        refund = send_event('refund.processed', {
            'id': 'refund_1', 'payment_id': 'pay_cap_1',
        }, event_key='refund')
        self.assertEqual(refund.status_code, 200)
        self.assertEqual(Payment.objects.get(gateway_payment_id='pay_cap_1').status, 'refunded')
        db_order.refresh_from_db()
        self.assertEqual(db_order.payment_status, 'refunded')

        ignored = send_event('payment.authorized', {
            'id': 'pay_auth_1', 'order_id': gateway_order_id,
        })
        self.assertEqual(ignored.data['status'], 'processed')
        self.assertEqual(WebhookEvent.objects.count(), 4)

        self.assertEqual(webhook.post(
            '/api/v1/payments/webhook/', data=json.dumps({'event': 'payment.captured'}),
            content_type='application/json', HTTP_X_RAZORPAY_SIGNATURE='bad',
        ).status_code, 400)
        no_event = json.dumps({'event': 'payment.captured'})
        self.assertEqual(webhook.post(
            '/api/v1/payments/webhook/', data=no_event, content_type='application/json',
            HTTP_X_RAZORPAY_SIGNATURE=sign(no_event, WEBHOOK_SECRET),
        ).status_code, 400)
