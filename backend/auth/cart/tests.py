from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Category, Product, ProductVariant


class CartTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            username='cart@example.com', email='cart@example.com',
            full_name='Cart User', password='StrongPass123!',
        )
        cat = Category.objects.create(name='Shoes', slug='shoes')
        self.product = Product.objects.create(
            category=cat, name='Runner', slug='runner', base_price=Decimal('1000.00')
        )
        self.variant = ProductVariant.objects.create(
            product=self.product, size='9', color='Blue', sku='RUN-9-BLUE', stock_quantity=2
        )
        self.client.force_authenticate(self.user)

    def test_cart_enforces_stock_and_scoping(self):
        res = self.client.post('/api/v1/cart/items/', {'variant_id': self.variant.pk, 'quantity': 2}, format='json')
        self.assertEqual(res.status_code, 201)
        over = self.client.post('/api/v1/cart/items/', {'variant_id': self.variant.pk, 'quantity': 1}, format='json')
        self.assertEqual(over.status_code, 400)
        cart = self.client.get('/api/v1/cart/')
        self.assertEqual(Decimal(cart.data['subtotal']), Decimal('2000.00'))
        self.assertEqual(cart.data['item_count'], 2)

        other = User.objects.create_user(username='other@example.com', email='other@example.com',
                                         full_name='Other', password='StrongPass123!')
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get('/api/v1/cart/').data['item_count'], 0)

    def test_cart_item_put_update_and_delete(self):
        created = self.client.post('/api/v1/cart/items/', {
            'variant_id': self.variant.pk, 'quantity': 1,
        }, format='json')
        self.assertEqual(created.status_code, 201)
        item_id = created.data['id']
        url = f'/api/v1/cart/items/{item_id}/'

        updated = self.client.put(url, {'quantity': 2}, format='json')
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data['quantity'], 2)
        self.assertEqual(Decimal(self.client.get('/api/v1/cart/').data['subtotal']), Decimal('2000.00'))

        too_many = self.client.put(url, {'quantity': 3}, format='json')
        self.assertEqual(too_many.status_code, 400)
        bad_quantity = self.client.put(url, {'quantity': 0}, format='json')
        self.assertEqual(bad_quantity.status_code, 400)

        self.assertEqual(self.client.delete(url).status_code, 204)
        self.assertEqual(self.client.get('/api/v1/cart/').data['item_count'], 0)

    def test_cart_item_validation_and_owner_scoping(self):
        self.assertEqual(self.client.post('/api/v1/cart/items/', {
            'variant_id': 99999, 'quantity': 1,
        }, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/v1/cart/items/', {
            'variant_id': self.variant.pk, 'quantity': 0,
        }, format='json').status_code, 400)
        self.assertEqual(self.client.post('/api/v1/cart/items/', {
            'variant_id': 'abc', 'quantity': 1,
        }, format='json').status_code, 400)

        created = self.client.post('/api/v1/cart/items/', {
            'variant_id': self.variant.pk, 'quantity': 1,
        }, format='json')
        other = User.objects.create_user(
            username='other2@example.com', email='other2@example.com',
            full_name='Other', password='StrongPass123!',
        )
        self.client.force_authenticate(other)
        url = f"/api/v1/cart/items/{created.data['id']}/"
        self.assertEqual(self.client.put(url, {'quantity': 2}, format='json').status_code, 404)
        self.assertEqual(self.client.delete(url).status_code, 404)

    def test_cart_requires_authentication(self):
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get('/api/v1/cart/').status_code, 401)
        self.assertEqual(self.client.post('/api/v1/cart/items/', {
            'variant_id': self.variant.pk, 'quantity': 1,
        }, format='json').status_code, 401)
