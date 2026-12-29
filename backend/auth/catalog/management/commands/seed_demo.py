from decimal import Decimal

from django.core.management.base import BaseCommand

from catalog.models import Category, Product, ProductImage, ProductVariant

DEMO = [
    {
        'category': ('T-Shirts', 't-shirts'),
        'products': [
            {
                'name': 'Performance Tee', 'slug': 'performance-tee',
                'description': 'Breathable dry-fit tee for training and everyday wear.',
                'base_price': Decimal('799.00'), 'discount_price': Decimal('599.00'),
                'is_featured': True, 'image': '/images/tee-black.svg',
                'variants': [
                    ('S', 'Black', 'PTE-S-BLK', 12), ('M', 'Black', 'PTE-M-BLK', 15),
                    ('L', 'Black', 'PTE-L-BLK', 10), ('XL', 'Black', 'PTE-XL-BLK', 4),
                    ('M', 'Red', 'PTE-M-RED', 8), ('L', 'Red', 'PTE-L-RED', 0),
                ],
            },
            {
                'name': 'Training Tee', 'slug': 'training-tee',
                'description': 'Lightweight cotton blend with a relaxed athletic fit.',
                'base_price': Decimal('699.00'), 'discount_price': None,
                'is_featured': False, 'image': '/images/tee-red.svg',
                'variants': [
                    ('S', 'Red', 'TTE-S-RED', 6), ('M', 'Red', 'TTE-M-RED', 9),
                    ('L', 'Red', 'TTE-L-RED', 7), ('XL', 'Red', 'TTE-XL-RED', 3),
                ],
            },
        ],
    },
    {
        'category': ('Outerwear', 'outerwear'),
        'products': [
            {
                'name': 'Training Jacket', 'slug': 'training-jacket',
                'description': 'Warm-up jacket with zip pockets and stretch cuffs.',
                'base_price': Decimal('1999.00'), 'discount_price': Decimal('1599.00'),
                'is_featured': True, 'image': '/images/jacket-black.svg',
                'variants': [
                    ('M', 'Black', 'TJK-M-BLK', 8), ('L', 'Black', 'TJK-L-BLK', 6),
                    ('XL', 'Black', 'TJK-XL-BLK', 2),
                ],
            },
            {
                'name': 'Fleece Hoodie', 'slug': 'fleece-hoodie',
                'description': 'Soft brushed fleece for cool evenings.',
                'base_price': Decimal('1499.00'), 'discount_price': None,
                'is_featured': False, 'image': '/images/hoodie-blue.svg',
                'variants': [
                    ('S', 'Blue', 'FHD-S-BLU', 5), ('M', 'Blue', 'FHD-M-BLU', 11),
                    ('L', 'Blue', 'FHD-L-BLU', 9), ('L', 'Grey', 'FHD-L-GRY', 4),
                ],
            },
        ],
    },
    {
        'category': ('Shorts', 'shorts'),
        'products': [
            {
                'name': 'Running Shorts', 'slug': 'running-shorts',
                'description': 'Quick-dry shorts with an adjustable waistband.',
                'base_price': Decimal('899.00'), 'discount_price': Decimal('749.00'),
                'is_featured': True, 'image': '/images/shorts-grey.svg',
                'variants': [
                    ('S', 'Grey', 'RSH-S-GRY', 10), ('M', 'Grey', 'RSH-M-GRY', 14),
                    ('L', 'Grey', 'RSH-L-GRY', 8), ('XL', 'Grey', 'RSH-XL-GRY', 5),
                ],
            },
        ],
    },
]


class Command(BaseCommand):
    help = 'Populate demo categories, products, variants and images.'

    def handle(self, *args, **options):
        created = 0
        for group in DEMO:
            category, _ = Category.objects.get_or_create(
                slug=group['category'][1],
                defaults={'name': group['category'][0]},
            )
            for item in group['products']:
                product, was_created = Product.objects.get_or_create(
                    slug=item['slug'],
                    defaults={
                        'category': category,
                        'name': item['name'],
                        'description': item['description'],
                        'base_price': item['base_price'],
                        'discount_price': item['discount_price'],
                        'is_featured': item['is_featured'],
                    },
                )
                if was_created:
                    created += 1
                    ProductImage.objects.create(
                        product=product, image_url=item['image'], display_order=0, is_primary=True
                    )
                for size, color, sku, stock in item['variants']:
                    ProductVariant.objects.get_or_create(
                        sku=sku,
                        defaults={
                            'product': product,
                            'size': size,
                            'color': color,
                            'stock_quantity': stock,
                        },
                    )
        self.stdout.write(self.style.SUCCESS(f'Demo catalog ready ({created} new products).'))
