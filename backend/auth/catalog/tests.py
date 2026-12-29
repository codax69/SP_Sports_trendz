from decimal import Decimal

from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from catalog.models import Category, Product, ProductImage, ProductVariant


class CatalogFilterTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.category = Category.objects.create(name='Tshirts', slug='tshirts')
        self.product = Product.objects.create(
            category=self.category, name='Cotton Tee', slug='cotton-tee',
            base_price=Decimal('500.00'), discount_price=Decimal('400.00'), is_featured=True,
        )
        ProductVariant.objects.create(
            product=self.product, size='M', color='Red', sku='TEE-M-RED', stock_quantity=5
        )
        ProductImage.objects.create(
            product=self.product, image_url='https://example.com/tee.jpg', is_primary=True
        )
        Product.objects.create(
            category=self.category, name='Hoodie', slug='hoodie', base_price=Decimal('1200.00')
        )

    def test_list_search_filter_sort_and_detail(self):
        res = self.client.get('/api/v1/products/?search=cotton&size=M&color=red&max_price=450&featured=true')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['count'], 1)
        self.assertEqual(res.data['results'][0]['slug'], 'cotton-tee')
        self.assertEqual(Decimal(res.data['results'][0]['price']), Decimal('400.00'))

        detail = self.client.get('/api/v1/products/cotton-tee/')
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(len(detail.data['variants']), 1)
        self.assertEqual(Decimal(detail.data['variants'][0]['price']), Decimal('400.00'))

        categories = self.client.get('/api/v1/categories/')
        self.assertEqual(categories.status_code, 200)
        self.assertEqual(len(categories.data), 1)
