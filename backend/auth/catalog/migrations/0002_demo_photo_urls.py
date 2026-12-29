from django.db import migrations


PRODUCT_PHOTOS = {
    'performance-tee': (
        '/images/tee-black.svg',
        'https://images.unsplash.com/photo-1620188500179-32ac33c60848?auto=format&fit=crop&w=1200&q=85',
    ),
    'training-tee': (
        '/images/tee-red.svg',
        'https://images.unsplash.com/photo-1586664887319-3d3df83840bd?auto=format&fit=crop&w=1200&q=85',
    ),
    'training-jacket': (
        '/images/jacket-black.svg',
        'https://images.unsplash.com/photo-1633942326027-5293945a22b4?auto=format&fit=crop&w=1200&q=85',
    ),
    'fleece-hoodie': (
        '/images/hoodie-blue.svg',
        'https://images.unsplash.com/photo-1619183036291-4dbe7854a859?auto=format&fit=crop&w=1200&q=85',
    ),
    'running-shorts': (
        '/images/shorts-grey.svg',
        'https://images.unsplash.com/photo-1685122089837-9eda7396bf86?auto=format&fit=crop&w=1200&q=85',
    ),
}

CATEGORY_PHOTOS = {
    't-shirts': 'https://images.unsplash.com/photo-1620188500179-32ac33c60848?auto=format&fit=crop&w=1000&q=85',
    'outerwear': 'https://images.unsplash.com/photo-1619183036291-4dbe7854a859?auto=format&fit=crop&w=1000&q=85',
    'shorts': 'https://images.unsplash.com/photo-1512291152593-07033c65b791?auto=format&fit=crop&w=1000&q=85',
}


def update_photo_urls(apps, schema_editor):
    Category = apps.get_model('catalog', 'Category')
    Product = apps.get_model('catalog', 'Product')
    ProductImage = apps.get_model('catalog', 'ProductImage')

    for slug, (old_url, new_url) in PRODUCT_PHOTOS.items():
        product = Product.objects.filter(slug=slug).first()
        if product:
            ProductImage.objects.filter(product=product, image_url=old_url).update(image_url=new_url)

    for slug, image_url in CATEGORY_PHOTOS.items():
        Category.objects.filter(slug=slug, image='').update(image=image_url)


def restore_demo_placeholders(apps, schema_editor):
    Category = apps.get_model('catalog', 'Category')
    Product = apps.get_model('catalog', 'Product')
    ProductImage = apps.get_model('catalog', 'ProductImage')

    for slug, (old_url, new_url) in PRODUCT_PHOTOS.items():
        product = Product.objects.filter(slug=slug).first()
        if product:
            ProductImage.objects.filter(product=product, image_url=new_url).update(image_url=old_url)

    for slug, image_url in CATEGORY_PHOTOS.items():
        Category.objects.filter(slug=slug, image=image_url).update(image='')


class Migration(migrations.Migration):
    dependencies = [('catalog', '0001_initial')]

    operations = [
        migrations.RunPython(update_photo_urls, restore_demo_placeholders),
    ]
