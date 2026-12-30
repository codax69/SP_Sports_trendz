from decimal import Decimal
import time

from django.core.management import call_command
from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import User
from catalog.cache import (
    LRUTTLCache,
    category_tree_cache,
    invalidate_catalog_caches,
    product_detail_cache,
    product_list_cache,
)
from catalog.models import Category, Product, ProductImage, ProductVariant


class CatalogFilterTests(TestCase):
    def setUp(self):
        invalidate_catalog_caches()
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

    def test_categories_tree_hides_inactive(self):
        child = Category.objects.create(name='Round Neck', slug='round-neck', parent=self.category)
        Category.objects.create(name='Hidden', slug='hidden', is_active=False)
        res = self.client.get('/api/v1/categories/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]['children'][0]['slug'], child.slug)

    def test_products_category_min_price_sort_and_pagination(self):
        res = self.client.get('/api/v1/products/?category=tshirts&min_price=1000&sort=price_desc&page=1')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['count'], 1)
        self.assertEqual(res.data['results'][0]['slug'], 'hoodie')

        sorted_asc = self.client.get('/api/v1/products/?sort=price_asc')
        self.assertEqual([r['slug'] for r in sorted_asc.data['results']], ['cotton-tee', 'hoodie'])

        paged = self.client.get('/api/v1/products/?page_size=1&page=2')
        self.assertEqual(paged.status_code, 200)
        self.assertEqual(paged.data['count'], 2)
        self.assertEqual(len(paged.data['results']), 1)
        self.assertIsNotNone(paged.data['previous'])

    def test_products_invalid_filters_and_missing_detail(self):
        bad_sort = self.client.get('/api/v1/products/?sort=bogus')
        self.assertEqual(bad_sort.status_code, 400)
        self.assertIn('sort', bad_sort.data)

        bad_price = self.client.get('/api/v1/products/?min_price=abc')
        self.assertEqual(bad_price.status_code, 400)
        self.assertIn('price', bad_price.data)

        self.assertEqual(self.client.get('/api/v1/products/does-not-exist/').status_code, 404)
        draft = Product.objects.create(
            category=self.category, name='Draft', slug='draft-tee',
            base_price=Decimal('300.00'), status=Product.Status.DRAFT,
        )
        self.assertEqual(self.client.get(f'/api/v1/products/{draft.slug}/').status_code, 404)

    def test_product_list_avoids_n_plus_one_queries(self):
        for i in range(8):
            prod = Product.objects.create(
                category=self.category, name=f'Item {i}', slug=f'item-{i}',
                base_price=Decimal('500.00') + i,
            )
            ProductImage.objects.create(
                product=prod, image_url=f'https://example.com/{i}.jpg', is_primary=True
            )
        invalidate_catalog_caches()
        # 1 count + 1 product list + 1 image prefetch (+ optional category lookup) = constant <= 4
        with self.assertNumQueries(3):
            res = self.client.get('/api/v1/products/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.data['count'], 10)

        # Second request must hit LRU cache with 0 DB queries
        with self.assertNumQueries(0):
            cached = self.client.get('/api/v1/products/')
        self.assertEqual(cached.status_code, 200)
        self.assertEqual(cached.data['count'], 10)

    def test_catalog_cache_invalidates_on_mutations_and_health_check(self):
        with self.assertNumQueries(1):
            self.assertEqual(self.client.get('/api/v1/categories/').status_code, 200)
        with self.assertNumQueries(0):
            self.assertEqual(self.client.get('/api/v1/categories/').status_code, 200)

        self.product.name = 'Updated Cotton Tee'
        self.product.save()
        self.assertEqual(len(product_list_cache), 0)
        self.assertIsNone(product_detail_cache.get(self.product.slug))

        health = self.client.get('/api/v1/health/')
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.data['status'], 'ok')


class LRUCacheTests(TestCase):
    def test_lru_eviction_ttl_and_prefix_invalidation(self):
        cache = LRUTTLCache(maxsize=2, default_ttl=10)
        cache.set('a:1', 'one')
        cache.set('b:1', 'two')
        self.assertEqual(cache.get('a:1'), 'one')  # promotes a:1 to MRU
        cache.set('a:2', 'three')  # evicts b:1
        self.assertIsNone(cache.get('b:1'))
        self.assertEqual(cache.get('a:1'), 'one')

        cache.invalidate_prefix('a:')
        self.assertEqual(len(cache), 0)

        cache.set('short', 'val', ttl=0.01)
        time.sleep(0.03)
        self.assertIsNone(cache.get('short'))


class SeedDemoCommandTests(TestCase):
    def test_seed_demo_populates_50_products_idempotently(self):
        call_command('seed_demo')
        self.assertEqual(Category.objects.filter(is_active=True).count(), 5)
        self.assertEqual(Product.objects.filter(status=Product.Status.ACTIVE).count(), 50)
        for product in Product.objects.prefetch_related('images', 'variants'):
            self.assertTrue(product.images.filter(is_primary=True).exists())
            self.assertGreaterEqual(product.variants.count(), 2)

        call_command('seed_demo')
        self.assertEqual(Category.objects.filter(is_active=True).count(), 5)
        self.assertEqual(Product.objects.filter(status=Product.Status.ACTIVE).count(), 50)
