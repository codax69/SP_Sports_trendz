from decimal import Decimal

from django.core.management.base import BaseCommand

from catalog.cache import invalidate_catalog_caches
from catalog.models import Category, Product, ProductImage, ProductVariant

IMG_TEE_NAVY = '/images/products/tee-navy-azure.jpg'
IMG_TEE_TANK = '/images/products/tee-tank-orange.jpg'
IMG_TEE_COMP = '/images/products/tee-compression-navy.jpg'

IMG_JACKET_AZURE = '/images/products/jacket-azure-navy.jpg'
IMG_JACKET_ORANGE = '/images/products/jacket-windbreaker-orange.jpg'

IMG_SHORTS_NAVY = '/images/products/shorts-navy-orange.jpg'
IMG_SHORTS_AZURE = '/images/products/shorts-mesh-azure.jpg'
IMG_SHORTS_CREAM = '/images/products/shorts-2in1-cream.jpg'

IMG_PANTS_NAVY = '/images/products/pants-navy-azure.jpg'
IMG_PANTS_CREAM = '/images/products/pants-joggers-cream.jpg'

IMG_GEAR_DUFFEL = '/images/products/gear-duffel-navy.jpg'
IMG_GEAR_BOTTLE = '/images/products/gear-bottle-gloves.jpg'
IMG_GEAR_CAP = '/images/products/gear-cap-socks.jpg'


def _apparel_variants(
    sku_prefix,
    primary_color,
    alt_color,
    out_of_stock_xl=False,
    extra_colors=(),
):
    sizes = [
        ('S', 10),
        ('M', 16),
        ('L', 12),
        ('XL', 0 if out_of_stock_xl else 6),
        ('XXL', 4),
    ]
    variants = [
        (size, primary_color, f'{sku_prefix}-{size}-{primary_color[:3].upper()}', stock)
        for size, stock in sizes
    ]
    variants.extend([
        ('M', alt_color, f'{sku_prefix}-M-{alt_color[:3].upper()}', 9),
        ('L', alt_color, f'{sku_prefix}-L-{alt_color[:3].upper()}', 7),
    ])
    variants.extend(
        ('M', color, f'{sku_prefix}-M-{color[:3].upper()}', 8)
        for color in extra_colors
    )
    return variants


def _gear_variants(sku_prefix, primary_color, alt_color):
    return [
        ('One Size', primary_color, f'{sku_prefix}-OS-{primary_color[:3].upper()}', 18),
        ('One Size', alt_color, f'{sku_prefix}-OS-{alt_color[:3].upper()}', 11),
    ]


CATALOG = [
    {
        'category': ('T-Shirts', 't-shirts', IMG_TEE_NAVY),
        'products': [
            {
                'name': 'Performance Tee', 'slug': 'performance-tee',
                'description': 'Breathable dry-fit jersey tee with underarm mesh gussets for high-output sessions.',
                'base_price': Decimal('899.00'), 'discount_price': Decimal('699.00'),
                'is_featured': True, 'images': [IMG_TEE_NAVY, IMG_TEE_COMP],
                'variants': _apparel_variants(
                    'PTE',
                    'Navy',
                    'Azure',
                    out_of_stock_xl=True,
                    extra_colors=('Blue', 'White', 'Red'),
                ),
            },
            {
                'name': 'Training Tee', 'slug': 'training-tee',
                'description': 'Lightweight stretch-knit tee built with flatlock seams for daily gym circuits.',
                'base_price': Decimal('749.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_TEE_TANK, IMG_TEE_NAVY],
                'variants': _apparel_variants('TTE', 'Orange', 'Navy'),
            },
            {
                'name': 'Mesh Tempo Tank', 'slug': 'mesh-tempo-tank',
                'description': 'Open-hole pinhole mesh training tank engineered for hot-weather sprints.',
                'base_price': Decimal('699.00'), 'discount_price': Decimal('549.00'),
                'is_featured': True, 'images': [IMG_TEE_TANK, IMG_TEE_NAVY],
                'variants': _apparel_variants('MTT', 'Orange', 'Navy'),
            },
            {
                'name': 'Compression Base Layer', 'slug': 'compression-base-layer',
                'description': 'Second-skin long sleeve base layer with articulated shoulder panels.',
                'base_price': Decimal('1199.00'), 'discount_price': Decimal('949.00'),
                'is_featured': True, 'images': [IMG_TEE_COMP, IMG_TEE_NAVY],
                'variants': _apparel_variants('CBL', 'Navy', 'Baltic'),
            },
            {
                'name': 'Seamless Sprint Tee', 'slug': 'seamless-sprint-tee',
                'description': 'Chafe-free tubular knit runner tee with zoned back ventilation.',
                'base_price': Decimal('999.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_TEE_NAVY, IMG_TEE_TANK],
                'variants': _apparel_variants('SST', 'Navy', 'Orange'),
            },
            {
                'name': 'Raglan Match Jersey', 'slug': 'raglan-match-jersey',
                'description': 'Moisture-wicking raglan sleeve match shirt with contrast chest seam.',
                'base_price': Decimal('949.00'), 'discount_price': Decimal('799.00'),
                'is_featured': False, 'images': [IMG_TEE_NAVY, IMG_TEE_COMP],
                'variants': _apparel_variants('RMJ', 'Azure', 'Navy'),
            },
            {
                'name': 'Drop-Shoulder Gym Tee', 'slug': 'drop-shoulder-gym-tee',
                'description': 'Relaxed heavy-cotton blend training tee for warm-ups and recovery days.',
                'base_price': Decimal('849.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_TEE_COMP, IMG_TEE_NAVY],
                'variants': _apparel_variants('DGT', 'Navy', 'Cream'),
            },
            {
                'name': 'Aero Long Sleeve', 'slug': 'aero-long-sleeve',
                'description': 'Cool-morning run top with thumbhole cuffs and reflective flatlock stitching.',
                'base_price': Decimal('1099.00'), 'discount_price': Decimal('899.00'),
                'is_featured': False, 'images': [IMG_TEE_COMP, IMG_TEE_TANK],
                'variants': _apparel_variants('ALS', 'Navy', 'Azure'),
            },
            {
                'name': 'Interval Muscle Tank', 'slug': 'interval-muscle-tank',
                'description': 'Wide-armhole sleeveless top cut for unrestricted overhead lifts.',
                'base_price': Decimal('649.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_TEE_TANK, IMG_TEE_COMP],
                'variants': _apparel_variants('IMT', 'Orange', 'Black'),
            },
            {
                'name': 'Pace Perforated Tee', 'slug': 'pace-perforated-tee',
                'description': 'Ultra-light laser-perforated racing shirt weighing under 120 grams.',
                'base_price': Decimal('1049.00'), 'discount_price': Decimal('849.00'),
                'is_featured': False, 'images': [IMG_TEE_NAVY, IMG_TEE_TANK],
                'variants': _apparel_variants('PPT', 'Azure', 'Orange'),
            },
        ],
    },
    {
        'category': ('Outerwear', 'outerwear', IMG_JACKET_AZURE),
        'products': [
            {
                'name': 'Training Jacket', 'slug': 'training-jacket',
                'description': 'Technical zip-up warm-up jacket with stand collar and storm-sealed pockets.',
                'base_price': Decimal('2199.00'), 'discount_price': Decimal('1799.00'),
                'is_featured': True, 'images': [IMG_JACKET_AZURE, IMG_JACKET_ORANGE],
                'variants': _apparel_variants('TJK', 'Azure', 'Navy', out_of_stock_xl=True),
            },
            {
                'name': 'Half-Zip Windbreaker', 'slug': 'half-zip-windbreaker',
                'description': 'Colorblocked ripstop pullover shell with DWR water-repellent finish.',
                'base_price': Decimal('1999.00'), 'discount_price': Decimal('1599.00'),
                'is_featured': True, 'images': [IMG_JACKET_ORANGE, IMG_JACKET_AZURE],
                'variants': _apparel_variants('HZW', 'Orange', 'Navy'),
            },
            {
                'name': 'Fleece Hoodie', 'slug': 'fleece-hoodie',
                'description': 'Brushed heavyweight athletic hoodie built for crisp morning track sessions.',
                'base_price': Decimal('1699.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_JACKET_AZURE, IMG_PANTS_CREAM],
                'variants': _apparel_variants('FHD', 'Navy', 'Cream'),
            },
            {
                'name': 'Storm Track Anorak', 'slug': 'storm-track-anorak',
                'description': 'Packable windproof anorak with vented back yoke and zip kangaroo pocket.',
                'base_price': Decimal('2399.00'), 'discount_price': Decimal('1949.00'),
                'is_featured': True, 'images': [IMG_JACKET_ORANGE, IMG_JACKET_AZURE],
                'variants': _apparel_variants('STA', 'Orange', 'Azure'),
            },
            {
                'name': 'Raglan Warm-Up Top', 'slug': 'raglan-warm-up-top',
                'description': 'Full-zip sideline layer with articulated elbows and elastic cuffs.',
                'base_price': Decimal('1899.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_JACKET_AZURE, IMG_JACKET_ORANGE],
                'variants': _apparel_variants('RWT', 'Azure', 'Navy'),
            },
            {
                'name': 'Thermal Training Vest', 'slug': 'thermal-training-vest',
                'description': 'Core-warming quilted athletic gilet that layers smoothly over base tees.',
                'base_price': Decimal('1799.00'), 'discount_price': Decimal('1499.00'),
                'is_featured': False, 'images': [IMG_JACKET_AZURE, IMG_TEE_COMP],
                'variants': _apparel_variants('TTV', 'Navy', 'Azure'),
            },
            {
                'name': 'Scuba Zip Hoodie', 'slug': 'scuba-zip-hoodie',
                'description': 'Structured double-knit zip hoodie with contoured three-panel hood.',
                'base_price': Decimal('2099.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_JACKET_AZURE, IMG_JACKET_ORANGE],
                'variants': _apparel_variants('SZH', 'Navy', 'Orange'),
            },
            {
                'name': 'Stadium Coach Jacket', 'slug': 'stadium-coach-jacket',
                'description': 'Snap-front nylon weather shell lined with breathable tricot mesh.',
                'base_price': Decimal('2499.00'), 'discount_price': Decimal('2099.00'),
                'is_featured': False, 'images': [IMG_JACKET_ORANGE, IMG_JACKET_AZURE],
                'variants': _apparel_variants('SCJ', 'Navy', 'Orange'),
            },
            {
                'name': 'Sprint Quarter-Zip', 'slug': 'sprint-quarter-zip',
                'description': 'Midweight stretch pullover with chin guard and concealed key pocket.',
                'base_price': Decimal('1549.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_JACKET_ORANGE, IMG_TEE_COMP],
                'variants': _apparel_variants('SQZ', 'Orange', 'Navy'),
            },
            {
                'name': 'All-Weather Shell', 'slug': 'all-weather-shell',
                'description': 'Seam-taped rain and wind running shell with drop-tail hem protection.',
                'base_price': Decimal('2799.00'), 'discount_price': Decimal('2299.00'),
                'is_featured': False, 'images': [IMG_JACKET_AZURE, IMG_JACKET_ORANGE],
                'variants': _apparel_variants('AWS', 'Azure', 'Navy'),
            },
        ],
    },
    {
        'category': ('Shorts', 'shorts', IMG_SHORTS_NAVY),
        'products': [
            {
                'name': 'Running Shorts', 'slug': 'running-shorts',
                'description': '5-inch quick-dry woven shorts with split hem and contrast drawcord.',
                'base_price': Decimal('899.00'), 'discount_price': Decimal('749.00'),
                'is_featured': True, 'images': [IMG_SHORTS_NAVY, IMG_SHORTS_CREAM],
                'variants': _apparel_variants('RSH', 'Navy', 'Orange'),
            },
            {
                'name': '2-in-1 Liner Shorts', 'slug': '2-in-1-liner-shorts',
                'description': 'Stretch outer short paired with a supportive inner compression liner.',
                'base_price': Decimal('1299.00'), 'discount_price': Decimal('1049.00'),
                'is_featured': True, 'images': [IMG_SHORTS_CREAM, IMG_SHORTS_NAVY],
                'variants': _apparel_variants('LSH', 'Cream', 'Navy'),
            },
            {
                'name': 'Mesh Court Shorts', 'slug': 'mesh-court-shorts',
                'description': '7-inch open-mesh basketball shorts with side stripe and deep pockets.',
                'base_price': Decimal('999.00'), 'discount_price': None,
                'is_featured': True, 'images': [IMG_SHORTS_AZURE, IMG_SHORTS_NAVY],
                'variants': _apparel_variants('MCS', 'Azure', 'Cream'),
            },
            {
                'name': 'Woven Training Shorts', 'slug': 'woven-training-shorts',
                'description': 'Abrasion-resistant 4-way stretch gym shorts built for barbell work.',
                'base_price': Decimal('1099.00'), 'discount_price': Decimal('899.00'),
                'is_featured': False, 'images': [IMG_SHORTS_NAVY, IMG_SHORTS_AZURE],
                'variants': _apparel_variants('WTS', 'Navy', 'Azure'),
            },
            {
                'name': 'Split Marathon Shorts', 'slug': 'split-marathon-shorts',
                'description': 'Featherweight 3-inch race shorts with internal gel stash pockets.',
                'base_price': Decimal('949.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_SHORTS_NAVY, IMG_SHORTS_CREAM],
                'variants': _apparel_variants('SMS', 'Navy', 'Orange', out_of_stock_xl=True),
            },
            {
                'name': 'Pocket Trail Shorts', 'slug': 'pocket-trail-shorts',
                'description': 'Durable utility run shorts with zippered back phone pocket.',
                'base_price': Decimal('1199.00'), 'discount_price': Decimal('999.00'),
                'is_featured': False, 'images': [IMG_SHORTS_CREAM, IMG_SHORTS_NAVY],
                'variants': _apparel_variants('PTS', 'Cream', 'Azure'),
            },
            {
                'name': 'Compression Half Tights', 'slug': 'compression-half-tights',
                'description': 'High-support thigh compression shorts reducing muscle vibration.',
                'base_price': Decimal('999.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_SHORTS_NAVY, IMG_SHORTS_AZURE],
                'variants': _apparel_variants('CHT', 'Navy', 'Black'),
            },
            {
                'name': 'Fleece Lounge Shorts', 'slug': 'fleece-lounge-shorts',
                'description': 'Soft French terry recovery shorts with raw-edge athletic hem.',
                'base_price': Decimal('849.00'), 'discount_price': Decimal('699.00'),
                'is_featured': False, 'images': [IMG_SHORTS_CREAM, IMG_PANTS_CREAM],
                'variants': _apparel_variants('FLS', 'Cream', 'Navy'),
            },
            {
                'name': 'Turf Practice Shorts', 'slug': 'turf-practice-shorts',
                'description': 'Breathable double-mesh field shorts with reinforced waistband.',
                'base_price': Decimal('949.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_SHORTS_AZURE, IMG_SHORTS_NAVY],
                'variants': _apparel_variants('TPS', 'Azure', 'Orange'),
            },
            {
                'name': 'Tempo Zip Shorts', 'slug': 'tempo-zip-shorts',
                'description': 'Clean tapered 6-inch cross-training shorts with dual zip pockets.',
                'base_price': Decimal('1149.00'), 'discount_price': Decimal('929.00'),
                'is_featured': False, 'images': [IMG_SHORTS_NAVY, IMG_SHORTS_CREAM],
                'variants': _apparel_variants('TZS', 'Navy', 'Azure'),
            },
        ],
    },
    {
        'category': ('Track Pants & Tights', 'track-pants', IMG_PANTS_NAVY),
        'products': [
            {
                'name': 'Tapered Track Pants', 'slug': 'tapered-track-pants',
                'description': 'Articulated knee track pants with ankle zips for easy on-and-off.',
                'base_price': Decimal('1599.00'), 'discount_price': Decimal('1299.00'),
                'is_featured': True, 'images': [IMG_PANTS_NAVY, IMG_PANTS_CREAM],
                'variants': _apparel_variants('TTP', 'Navy', 'Azure'),
            },
            {
                'name': 'Fleece Training Joggers', 'slug': 'fleece-training-joggers',
                'description': 'Heavyweight brushed fleece joggers with contrast rib cuffs.',
                'base_price': Decimal('1499.00'), 'discount_price': Decimal('1199.00'),
                'is_featured': True, 'images': [IMG_PANTS_CREAM, IMG_PANTS_NAVY],
                'variants': _apparel_variants('FTJ', 'Cream', 'Navy'),
            },
            {
                'name': 'Zip-Ankle Warm-Up Pants', 'slug': 'zip-ankle-warm-up-pants',
                'description': 'Woven track pants designed to pull smoothly over running shoes.',
                'base_price': Decimal('1649.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_PANTS_NAVY, IMG_JACKET_AZURE],
                'variants': _apparel_variants('ZWP', 'Navy', 'Orange'),
            },
            {
                'name': 'Tech Cargo Track Pants', 'slug': 'tech-cargo-track-pants',
                'description': 'Stretch woven cargo joggers with low-profile bellows side pockets.',
                'base_price': Decimal('1899.00'), 'discount_price': Decimal('1549.00'),
                'is_featured': False, 'images': [IMG_PANTS_NAVY, IMG_PANTS_CREAM],
                'variants': _apparel_variants('TCP', 'Navy', 'Cream'),
            },
            {
                'name': 'Thermal Running Tights', 'slug': 'thermal-running-tights',
                'description': 'Brushed interior cold-weather tights with reflective calf trim.',
                'base_price': Decimal('1449.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_PANTS_NAVY, IMG_TEE_COMP],
                'variants': _apparel_variants('TRT', 'Navy', 'Azure', out_of_stock_xl=True),
            },
            {
                'name': 'Rib-Cuff Sweatpants', 'slug': 'rib-cuff-sweatpants',
                'description': 'Relaxed midweight cotton-fleece sweatpants for travel and rest days.',
                'base_price': Decimal('1399.00'), 'discount_price': Decimal('1099.00'),
                'is_featured': False, 'images': [IMG_PANTS_CREAM, IMG_PANTS_NAVY],
                'variants': _apparel_variants('RCS', 'Cream', 'Navy'),
            },
            {
                'name': 'Compression Full Leggings', 'slug': 'compression-full-leggings',
                'description': 'Targeted-support full-length tights with anti-slip elastic waist.',
                'base_price': Decimal('1349.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_PANTS_NAVY, IMG_TEE_COMP],
                'variants': _apparel_variants('CFL', 'Navy', 'Black'),
            },
            {
                'name': 'Woven Utility Joggers', 'slug': 'woven-utility-joggers',
                'description': 'Quick-dry ripstop joggers for outdoor conditioning and track warm-ups.',
                'base_price': Decimal('1749.00'), 'discount_price': Decimal('1449.00'),
                'is_featured': False, 'images': [IMG_PANTS_NAVY, IMG_PANTS_CREAM],
                'variants': _apparel_variants('WUJ', 'Azure', 'Navy'),
            },
            {
                'name': 'Travel Knit Trousers', 'slug': 'travel-knit-trousers',
                'description': 'Tailored interlock knit athletic pants that transition cleanly off the field.',
                'base_price': Decimal('1799.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_PANTS_CREAM, IMG_PANTS_NAVY],
                'variants': _apparel_variants('TKT', 'Cream', 'Navy'),
            },
            {
                'name': 'Sprint Hybrid Pants', 'slug': 'sprint-hybrid-pants',
                'description': 'Wind-blocking front weave paired with breathable stretch knit back panels.',
                'base_price': Decimal('1949.00'), 'discount_price': Decimal('1599.00'),
                'is_featured': False, 'images': [IMG_PANTS_NAVY, IMG_PANTS_CREAM],
                'variants': _apparel_variants('SHP', 'Navy', 'Azure'),
            },
        ],
    },
    {
        'category': ('Accessories & Gear', 'accessories', IMG_GEAR_DUFFEL),
        'products': [
            {
                'name': 'Training Duffel Bag', 'slug': 'training-duffel-bag',
                'description': '38L ripstop gym duffel with ventilated shoe compartment and webbing straps.',
                'base_price': Decimal('2299.00'), 'discount_price': Decimal('1899.00'),
                'is_featured': True, 'images': [IMG_GEAR_DUFFEL, IMG_GEAR_CAP],
                'variants': _gear_variants('TDB', 'Navy', 'Orange'),
            },
            {
                'name': 'Insulated Gym Bottle', 'slug': 'insulated-gym-bottle',
                'description': '900ml double-wall stainless steel sports flask with leak-proof chug cap.',
                'base_price': Decimal('899.00'), 'discount_price': Decimal('749.00'),
                'is_featured': True, 'images': [IMG_GEAR_BOTTLE, IMG_GEAR_DUFFEL],
                'variants': _gear_variants('IGB', 'Azure', 'Navy'),
            },
            {
                'name': 'Performance Running Cap', 'slug': 'performance-running-cap',
                'description': 'Featherweight 5-panel cap with laser-perforated side panels and sweatband.',
                'base_price': Decimal('599.00'), 'discount_price': None,
                'is_featured': True, 'images': [IMG_GEAR_CAP, IMG_GEAR_DUFFEL],
                'variants': _gear_variants('PRC', 'Navy', 'Orange'),
            },
            {
                'name': 'Grip Training Gloves', 'slug': 'grip-training-gloves',
                'description': 'Padded suede-palm lifting gloves with breathable mesh backhand.',
                'base_price': Decimal('699.00'), 'discount_price': Decimal('549.00'),
                'is_featured': False, 'images': [IMG_GEAR_BOTTLE, IMG_GEAR_CAP],
                'variants': _gear_variants('GTG', 'Navy', 'Azure'),
            },
            {
                'name': 'Athletic Crew Socks', 'slug': 'athletic-crew-socks',
                'description': '3-pack cushioned arch-compression crew socks built for turf and court.',
                'base_price': Decimal('499.00'), 'discount_price': Decimal('399.00'),
                'is_featured': False, 'images': [IMG_GEAR_CAP, IMG_GEAR_BOTTLE],
                'variants': _gear_variants('ACS', 'Navy', 'Orange'),
            },
            {
                'name': 'Convertible Gym Backpack', 'slug': 'convertible-gym-backpack',
                'description': '28L water-resistant pack with padded sleeve and dual bottle holsters.',
                'base_price': Decimal('2499.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_GEAR_DUFFEL, IMG_GEAR_BOTTLE],
                'variants': _gear_variants('CGB', 'Navy', 'Azure'),
            },
            {
                'name': 'No-Show Runner Socks', 'slug': 'no-show-runner-socks',
                'description': 'Blister-tab heel ankle socks in moisture-wicking merino-nylon blend.',
                'base_price': Decimal('449.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_GEAR_CAP, IMG_GEAR_DUFFEL],
                'variants': _gear_variants('NRS', 'Azure', 'Cream'),
            },
            {
                'name': 'Compact Crossbody Sling', 'slug': 'compact-crossbody-sling',
                'description': 'Hands-free ripstop running and commute sling for keys, cards, and phone.',
                'base_price': Decimal('1199.00'), 'discount_price': Decimal('949.00'),
                'is_featured': False, 'images': [IMG_GEAR_DUFFEL, IMG_GEAR_CAP],
                'variants': _gear_variants('CCS', 'Navy', 'Orange'),
            },
            {
                'name': 'Wrist Support Wraps', 'slug': 'wrist-support-wraps',
                'description': 'Heavy-elastic thumb-loop wrist wraps for pressing and heavy pulls.',
                'base_price': Decimal('549.00'), 'discount_price': None,
                'is_featured': False, 'images': [IMG_GEAR_BOTTLE, IMG_GEAR_CAP],
                'variants': _gear_variants('WSW', 'Navy', 'Orange'),
            },
            {
                'name': 'Microfiber Gym Towel', 'slug': 'microfiber-gym-towel',
                'description': 'Fast-drying compact bench towel with sewn corner hanging loop.',
                'base_price': Decimal('399.00'), 'discount_price': Decimal('329.00'),
                'is_featured': False, 'images': [IMG_GEAR_CAP, IMG_GEAR_BOTTLE],
                'variants': _gear_variants('MGT', 'Azure', 'Navy'),
            },
        ],
    },
]


class Command(BaseCommand):
    help = 'Populate 5 sportswear categories and 50 themed products with variants and images.'

    def handle(self, *args, **options):
        created = 0
        updated = 0

        for group in CATALOG:
            cat_name, cat_slug, cat_image = group['category']
            category, _ = Category.objects.update_or_create(
                slug=cat_slug,
                defaults={'name': cat_name, 'image': cat_image, 'is_active': True},
            )

            for item in group['products']:
                product, was_created = Product.objects.update_or_create(
                    slug=item['slug'],
                    defaults={
                        'category': category,
                        'name': item['name'],
                        'description': item['description'],
                        'base_price': item['base_price'],
                        'discount_price': item['discount_price'],
                        'is_featured': item['is_featured'],
                        'status': Product.Status.ACTIVE,
                    },
                )
                if was_created:
                    created += 1
                else:
                    updated += 1

                # Replace product gallery images cleanly to stay idempotent across re-seeds.
                product.images.all().delete()
                for idx, url in enumerate(item['images']):
                    ProductImage.objects.create(
                        product=product,
                        image_url=url,
                        display_order=idx,
                        is_primary=(idx == 0),
                    )

                for size, color, sku, stock in item['variants']:
                    ProductVariant.objects.update_or_create(
                        sku=sku,
                        defaults={
                            'product': product,
                            'size': size,
                            'color': color,
                            'stock_quantity': stock,
                        },
                    )

        invalidate_catalog_caches()
        total_products = Product.objects.filter(status=Product.Status.ACTIVE).count()
        self.stdout.write(
            self.style.SUCCESS(
                f'Catalog ready: {created} created, {updated} updated, {total_products} active products total.'
            )
        )
