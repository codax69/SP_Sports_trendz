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
