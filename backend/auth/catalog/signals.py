from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .cache import invalidate_catalog_caches
from .models import Category, Product, ProductImage, ProductVariant


@receiver([post_save, post_delete], sender=Category)
def invalidate_on_category_change(sender, **kwargs):
    invalidate_catalog_caches()


@receiver([post_save, post_delete], sender=Product)
def invalidate_on_product_change(sender, instance, **kwargs):
    invalidate_catalog_caches(slug=instance.slug)


@receiver([post_save, post_delete], sender=ProductVariant)
def invalidate_on_variant_change(sender, instance, **kwargs):
    slug = instance.product.slug if instance.product_id else None
    invalidate_catalog_caches(slug=slug)


@receiver([post_save, post_delete], sender=ProductImage)
def invalidate_on_image_change(sender, instance, **kwargs):
    slug = instance.product.slug if instance.product_id else None
    invalidate_catalog_caches(slug=slug)
