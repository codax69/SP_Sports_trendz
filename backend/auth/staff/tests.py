from decimal import Decimal

from django.contrib.admin.models import LogEntry
from django.core import mail
from django.test import TestCase, override_settings
from rest_framework.test import APIClient

from accounts.models import Address, User
from catalog.models import Category, Product, ProductImage, ProductVariant
from orders.models import Order
from payments.models import Payment, WebhookEvent


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class StaffApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.staff = User.objects.create_superuser(
            username='admin', email='admin@example.com',
            full_name='Store Admin', password='StrongPass123!',
        )
        self.staff_only = User.objects.create_user(
            username='staffonly@example.com', email='staffonly@example.com',
            full_name='Staff Only', password='StrongPass123!', is_staff=True,
        )
        self.buyer = User.objects.create_user(
            username='buyer@example.com', email='buyer@example.com',
            full_name='Store Buyer', password='StrongPass123!',
        )
        self.address = Address.objects.create(
            user=self.buyer, name='Buyer', phone='9999999999', address='1 Main St',
            city='Pune', state='MH', pincode='411001', country='India',
        )
        self.category = Category.objects.create(name='Apparel', slug='apparel')
        self.product = Product.objects.create(
            category=self.category, name='Jacket', slug='jacket',
            base_price=Decimal('1000.00'),
        )
        self.variant = ProductVariant.objects.create(
            product=self.product, size='L', color='Black', sku='JKT-L-BLK', stock_quantity=2
        )
        self.image = ProductImage.objects.create(
            product=self.product, image_url='https://example.com/jacket.jpg', is_primary=True
        )
        self.client.force_authenticate(self.staff)

    def _create_order(self, payment_method='cod'):
        order = Order.objects.create(
            user=self.buyer, subtotal=Decimal('1000.00'), total_amount=Decimal('1000.00'),
            payment_method=payment_method,
            payment_status=Order.PaymentStatus.COD_PENDING if payment_method == 'cod' else Order.PaymentStatus.PAID,
            order_status=Order.OrderStatus.CONFIRMED if payment_method == 'cod' else Order.OrderStatus.PENDING_PAYMENT,
            address_name='Buyer', address_phone='9999999999', address_line='1 Main St',
            address_city='Pune', address_state='MH', address_pincode='411001', address_country='India',
        )
        order.items.create(
            product=self.product, variant=self.variant, name='Jacket', sku=self.variant.sku,
            size='L', color='Black', unit_price=Decimal('1000.00'), quantity=1,
            total=Decimal('1000.00'),
        )
        return order

    def test_staff_permissions_required(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/v1/admin/dashboard/').status_code, 401)
        for user in (self.buyer, self.staff_only):
            self.client.force_authenticate(user)
            for path in [
                '/api/v1/admin/dashboard/', '/api/v1/admin/products/',
                '/api/v1/admin/categories/', '/api/v1/admin/orders/',
                '/api/v1/admin/customers/', '/api/v1/admin/payments/',
                '/api/v1/admin/webhook-events/', '/api/v1/admin/audit-log/',
            ]:
                self.assertEqual(self.client.get(path).status_code, 403, path)

    def test_dashboard_stats(self):
        self._create_order('cod')
        self.variant.stock_quantity = 1
        self.variant.save()
        res = self.client.get('/api/v1/admin/dashboard/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['order_count'], 1)
        self.assertEqual(res.data['customer_count'], 1)
        self.assertEqual(res.data['paid_revenue'], 0)
        self.assertEqual(res.data['pending_cod_total'], Decimal('1000.00'))
        self.assertEqual(res.data['low_stock_count'], 1)
        self.assertEqual(len(res.data['recent_orders']), 1)
        self.assertEqual(res.data['orders_by_status']['confirmed'], 1)

    def test_category_product_variant_image_crud(self):
        cat = self.client.post('/api/v1/admin/categories/', {'name': 'Footwear'}, format='json')
        self.assertEqual(cat.status_code, 201)
        self.assertEqual(cat.data['slug'], 'footwear')

        product = self.client.post('/api/v1/admin/products/', {
            'name': 'Running Shoe', 'category': cat.data['id'], 'base_price': '2500.00',
            'discount_price': '2000.00', 'description': 'Lightweight',
        }, format='json')
        self.assertEqual(product.status_code, 201)
        self.assertEqual(product.data['slug'], 'running-shoe')

        invalid = self.client.post('/api/v1/admin/products/', {
            'name': 'Bad Shoe', 'category': cat.data['id'],
            'base_price': '100.00', 'discount_price': '200.00',
        }, format='json')
        self.assertEqual(invalid.status_code, 400)

        variant = self.client.post('/api/v1/admin/variants/', {
            'product': product.data['id'], 'size': '9', 'color': 'Blue', 'stock_quantity': 10,
        }, format='json')
        self.assertEqual(variant.status_code, 201)
        self.assertTrue(variant.data['sku'])

        image = self.client.post('/api/v1/admin/product-images/', {
            'product': product.data['id'], 'image_url': 'https://example.com/shoe.jpg',
            'is_primary': True,
        }, format='json')
        self.assertEqual(image.status_code, 201)
        second_image = self.client.post('/api/v1/admin/product-images/', {
            'product': product.data['id'], 'image_url': 'https://example.com/shoe-2.jpg',
            'is_primary': True,
        }, format='json')
        self.assertEqual(second_image.status_code, 201, second_image.data)
        self.assertFalse(ProductImage.objects.get(pk=image.data['id']).is_primary)

        update = self.client.patch(
            f"/api/v1/admin/variants/{variant.data['id']}/", {'stock_quantity': 15}, format='json'
        )
        self.assertEqual(update.status_code, 200)
        self.assertEqual(update.data['stock_quantity'], 15)

        low_stock = self.client.get('/api/v1/admin/variants/?low_stock=true')
        self.assertEqual(low_stock.status_code, 200)
        self.assertEqual(low_stock.data['results'][0]['id'], self.variant.pk)

        deleted = self.client.delete(f"/api/v1/admin/categories/{cat.data['id']}/")
        self.assertEqual(deleted.status_code, 409)

        self.assertEqual(self.client.delete(f"/api/v1/admin/products/{product.data['id']}/").status_code, 204)
        self.assertEqual(LogEntry.objects.filter(change_message__icontains='Created').count(), 3)
        self.assertEqual(LogEntry.objects.filter(change_message='Updated product variant.').count(), 1)
        self.assertEqual(LogEntry.objects.filter(change_message='Deleted product.').count(), 1)

    def test_catalog_edits_invalidate_public_cache(self):
        detail = self.client.get('/api/v1/products/jacket/')
        self.assertEqual(detail.status_code, 200)
        updated = self.client.patch(
            f'/api/v1/admin/products/{self.product.pk}/', {'name': 'Winter Jacket'}, format='json'
        )
        self.assertEqual(updated.status_code, 200)
        refreshed = APIClient().get('/api/v1/products/jacket/')
        self.assertEqual(refreshed.data['name'], 'Winter Jacket')

    def test_order_status_transitions_and_tracking(self):
        order = self._create_order('cod')
        invalid = self.client.post(
            f'/api/v1/admin/orders/{order.order_number}/status/',
            {'order_status': 'delivered'}, format='json',
        )
        self.assertEqual(invalid.status_code, 400)

        packed = self.client.post(
            f'/api/v1/admin/orders/{order.order_number}/status/',
            {'order_status': 'packed'}, format='json',
        )
        self.assertEqual(packed.status_code, 200)
        self.assertEqual(packed.data['order_status'], 'packed')
        self.assertEqual(packed.data['allowed_transitions'], ['shipped'])

        shipped = self.client.post(
            f'/api/v1/admin/orders/{order.order_number}/status/',
            {'order_status': 'shipped'}, format='json',
        )
        self.assertEqual(shipped.status_code, 200)

        tracking = self.client.put(
            f'/api/v1/admin/orders/{order.order_number}/tracking/',
            {'courier_name': 'Delhivery', 'tracking_number': 'TRK123', 'tracking_url': 'https://example.com/track'},
            format='json',
        )
        self.assertEqual(tracking.status_code, 200)
        self.assertEqual(tracking.data['tracking_number'], 'TRK123')

        bad_url = self.client.put(
            f'/api/v1/admin/orders/{order.order_number}/tracking/',
            {'tracking_url': 'javascript:alert(1)'}, format='json',
        )
        self.assertEqual(bad_url.status_code, 400)

        delivered = self.client.post(
            f'/api/v1/admin/orders/{order.order_number}/status/',
            {'order_status': 'delivered'}, format='json',
        )
        self.assertEqual(delivered.status_code, 200)

    def test_order_cancel_marks_refund_required_and_restores_stock_once(self):
        order = self._create_order('razorpay')
        order.payment_status = Order.PaymentStatus.PAID
        order.save(update_fields=['payment_status'])
        self.variant.stock_quantity = 0
        self.variant.save(update_fields=['stock_quantity'])

        cancelled = self.client.post(f'/api/v1/admin/orders/{order.order_number}/cancel/')
        self.assertEqual(cancelled.status_code, 200)
        self.assertEqual(cancelled.data['order_status'], 'cancelled')
        self.assertEqual(cancelled.data['payment_status'], 'refund_required')
        self.assertEqual(cancelled.data['stock_restored'], True)
        self.variant.refresh_from_db()
        self.assertEqual(self.variant.stock_quantity, 1)

        refunded = self.client.post(f'/api/v1/admin/orders/{order.order_number}/mark-refunded/')
        self.assertEqual(refunded.status_code, 200)
        self.assertEqual(refunded.data['payment_status'], 'refunded')

    def test_mark_cod_paid_and_customer_detail(self):
        order = self._create_order('cod')
        paid = self.client.post(f'/api/v1/admin/orders/{order.order_number}/mark-cod-paid/')
        self.assertEqual(paid.status_code, 200)
        self.assertEqual(paid.data['payment_status'], 'paid')
        self.assertEqual(
            self.client.post(f'/api/v1/admin/orders/{order.order_number}/mark-cod-paid/').status_code,
            400,
        )

        customer = self.client.get(f'/api/v1/admin/customers/{self.buyer.pk}/')
        self.assertEqual(customer.status_code, 200)
        self.assertEqual(len(customer.data['addresses']), 1)
        self.assertEqual(len(customer.data['recent_orders']), 1)
        self.assertEqual(Decimal(customer.data['total_spent']), Decimal('1000.00'))

    def test_payments_and_webhooks_are_read_only(self):
        order = self._create_order('razorpay')
        payment = Payment.objects.create(
            order=order, gateway_order_id='rzp_order_1', amount=Decimal('1000.00'),
            status=Payment.Status.CAPTURED,
        )
        WebhookEvent.objects.create(
            event_id='evt_1', event_type='payment.captured', payload={'id': 'evt_1'}
        )
        listing = self.client.get('/api/v1/admin/payments/')
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(len(listing.data['results']), 1)
        self.assertEqual(self.client.patch(
            f'/api/v1/admin/payments/{payment.pk}/', {'amount': '1.00'}, format='json'
        ).status_code, 405)
        self.assertEqual(self.client.delete(f'/api/v1/admin/payments/{payment.pk}/').status_code, 405)
        self.assertEqual(self.client.get('/api/v1/admin/webhook-events/').data['results'][0]['event_id'], 'evt_1')

    def test_audit_log_records_staff_changes(self):
        self.client.patch(
            f'/api/v1/admin/products/{self.product.pk}/', {'name': 'Updated Jacket'}, format='json'
        )
        audit = self.client.get('/api/v1/admin/audit-log/?search=Updated product')
        self.assertEqual(audit.status_code, 200)
        self.assertEqual(audit.data['results'][0]['user_email'], 'admin@example.com')

    def test_admin_ui_endpoints_respond(self):
        order = self._create_order('cod')
        endpoints = [
            '/api/v1/admin/dashboard/',
            '/api/v1/admin/categories/',
            '/api/v1/admin/products/',
            '/api/v1/admin/variants/',
            '/api/v1/admin/product-images/',
            '/api/v1/admin/customers/',
            f'/api/v1/admin/customers/{self.buyer.pk}/',
            '/api/v1/admin/orders/',
            f'/api/v1/admin/orders/{order.order_number}/',
            '/api/v1/admin/payments/',
            '/api/v1/admin/webhook-events/',
            '/api/v1/admin/audit-log/',
        ]
        for path in endpoints:
            response = self.client.get(path)
            self.assertEqual(response.status_code, 200, path)
        detail = self.client.get(f'/api/v1/admin/orders/{order.order_number}/').data
        self.assertTrue(detail['is_cancellable'])
        self.assertEqual(
            list(detail['allowed_transitions']),
            [Order.OrderStatus.PACKED, Order.OrderStatus.CANCELLED],
        )
        customer = self.client.get(f'/api/v1/admin/customers/{self.buyer.pk}/').data
        self.assertEqual(len(customer['addresses']), 1)
        self.assertEqual(len(customer['recent_orders']), 1)

    def test_admin_login_requires_staff_and_valid_credentials(self):
        self.client.force_authenticate(None)
        bad_creds = self.client.post('/api/v1/admin/login/', {
            'email': 'admin@example.com', 'password': 'wrong',
        }, format='json')
        self.assertEqual(bad_creds.status_code, 401)

        non_staff = self.client.post('/api/v1/admin/login/', {
            'email': 'buyer@example.com', 'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(non_staff.status_code, 403)

        staff_only = self.client.post('/api/v1/admin/login/', {
            'email': 'staffonly@example.com', 'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(staff_only.status_code, 403)

        # Login works with either superuser username or email
        by_username = self.client.post('/api/v1/admin/login/', {
            'email': 'admin', 'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(by_username.status_code, 200)
        self.assertTrue(by_username.data['user']['is_superuser'])

        ok = self.client.post('/api/v1/admin/login/', {
            'email': 'admin@example.com', 'password': 'StrongPass123!',
        }, format='json')
        self.assertEqual(ok.status_code, 200)
        self.assertIn('access', ok.data)
        self.assertTrue(ok.data['user']['is_staff'])
        self.assertTrue(ok.data['user']['is_superuser'])
        self.assertIn('refresh_token', ok.cookies)
