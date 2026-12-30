from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from cart.models import Cart, CartItem
from catalog.cache import invalidate_catalog_caches
from catalog.models import Product, ProductVariant

from .models import Order, OrderItem


def money(value):
    return Decimal(value).quantize(Decimal('0.01'), rounding=ROUND_HALF_UP)


def calculate_totals(subtotal):
    subtotal = money(subtotal)
    if subtotal >= settings.FREE_SHIPPING_LIMIT:
        shipping = Decimal('0.00')
    else:
        shipping = money(settings.SHIPPING_CHARGE)
    tax = money(subtotal * settings.TAX_RATE)
    total = money(subtotal + shipping + tax)
    return subtotal, shipping, tax, total


def get_order_lines(user):
    cart = Cart.objects.filter(user=user).first()
    if cart is None:
        raise ValidationError({'cart': 'Your cart is empty.'})

    cart_items = list(
        cart.items.select_related('variant', 'variant__product').prefetch_related(
            'variant__product__images'
        )
    )
    if not cart_items:
        raise ValidationError({'cart': 'Your cart is empty.'})

    lines = []
    for item in cart_items:
        variant = item.variant
        if variant.product.status != Product.Status.ACTIVE:
            raise ValidationError({'cart': f'{variant.product.name} is no longer available.'})
        unit_price = money(variant.price)
        image = variant.product.primary_image()
        lines.append({
            'cart_item_id': item.id,
            'variant': variant,
            'product': variant.product,
            'name': variant.product.name,
            'sku': variant.sku,
            'size': variant.size,
            'color': variant.color,
            'image_url': image.image_url if image else '',
            'unit_price': unit_price,
            'quantity': item.quantity,
            'total': money(unit_price * item.quantity),
        })
    return lines


def validate_stock(lines, locked_variants):
    for line in lines:
        variant = locked_variants.get(line['variant'].pk)
        if variant is None or line['quantity'] > variant.stock_quantity:
            raise ValidationError({
                'stock': f"Insufficient stock for {line['name']} ({line['size']} / {line['color']})."
            })


def preview_checkout(user, address):
    lines = get_order_lines(user)
    subtotal, shipping, tax, total = calculate_totals(sum((l['total'] for l in lines), Decimal('0.00')))
    return {
        'address': {
            'id': address.pk,
            'name': address.name,
            'phone': address.phone,
            'address': address.address,
            'city': address.city,
            'state': address.state,
            'pincode': address.pincode,
            'country': address.country,
        },
        'items': [
            {
                'variant_id': l['variant'].pk,
                'name': l['name'],
                'image_url': l['image_url'],
                'size': l['size'],
                'color': l['color'],
                'unit_price': l['unit_price'],
                'quantity': l['quantity'],
                'total': l['total'],
            }
            for l in lines
        ],
        'subtotal': subtotal,
        'shipping_charge': shipping,
        'tax_amount': tax,
        'total_amount': total,
        'payment_methods': [Order.PaymentMethod.RAZORPAY, Order.PaymentMethod.COD],
    }


def create_order(user, address, payment_method, idempotency_key=None):
    if payment_method not in Order.PaymentMethod.values:
        raise ValidationError({'payment_method': 'Invalid payment method.'})

    if idempotency_key:
        existing = Order.objects.filter(user=user, idempotency_key=idempotency_key).first()
        if existing:
            return existing, True

    with transaction.atomic():
        if idempotency_key:
            existing = (
                Order.objects.select_for_update()
                .filter(user=user, idempotency_key=idempotency_key)
                .first()
            )
            if existing:
                return existing, True

        lines = get_order_lines(user)
        variant_ids = sorted({l['variant'].pk for l in lines})
        locked_variants = {
            v.pk: v
            for v in ProductVariant.objects.select_for_update()
            .filter(pk__in=variant_ids)
            .order_by('pk')
        }
        validate_stock(lines, locked_variants)

        subtotal, shipping, tax, total = calculate_totals(
            sum((l['total'] for l in lines), Decimal('0.00'))
        )
        is_cod = payment_method == Order.PaymentMethod.COD
        order = Order.objects.create(
            user=user,
            subtotal=subtotal,
            shipping_charge=shipping,
            tax_amount=tax,
            total_amount=total,
            payment_method=payment_method,
            payment_status=Order.PaymentStatus.COD_PENDING if is_cod else Order.PaymentStatus.PENDING,
            order_status=Order.OrderStatus.CONFIRMED if is_cod else Order.OrderStatus.PENDING_PAYMENT,
            address_name=address.name,
            address_phone=address.phone,
            address_line=address.address,
            address_city=address.city,
            address_state=address.state,
            address_pincode=address.pincode,
            address_country=address.country,
            idempotency_key=idempotency_key or None,
            expires_at=None if is_cod else (
                timezone.now() + timezone.timedelta(minutes=settings.ORDER_RESERVATION_MINUTES)
            ),
            confirmed_at=timezone.now() if is_cod else None,
        )

        order_items = []
        for line in lines:
            variant = locked_variants[line['variant'].pk]
            variant.stock_quantity -= line['quantity']
            variant.save(update_fields=['stock_quantity'])
            image = line['product'].primary_image()
            order_items.append(
                OrderItem(
                    order=order,
                    product=line['product'],
                    variant=variant,
                    name=line['name'],
                    sku=line['sku'],
                    size=line['size'],
                    color=line['color'],
                    unit_price=line['unit_price'],
                    quantity=line['quantity'],
                    total=line['total'],
                    image_url=image.image_url if image else '',
                )
            )
        OrderItem.objects.bulk_create(order_items)

        if is_cod:
            from notifications.emails import send_order_confirmation_email

            CartItem.objects.filter(cart__user=order.user).delete()
            transaction.on_commit(lambda: send_order_confirmation_email(order))
        transaction.on_commit(invalidate_catalog_caches)
    return order, False


def confirm_order(order):
    from notifications.emails import send_order_confirmation_email

    with transaction.atomic():
        locked = Order.objects.select_for_update().get(pk=order.pk)
        if locked.order_status == Order.OrderStatus.CANCELLED:
            return False
        if locked.order_status == Order.OrderStatus.PENDING_PAYMENT:
            locked.order_status = Order.OrderStatus.CONFIRMED
            locked.confirmed_at = timezone.now()
            locked.payment_status = Order.PaymentStatus.PAID
            locked.expires_at = None
            locked.save(update_fields=['order_status', 'confirmed_at', 'payment_status', 'expires_at'])
        CartItem.objects.filter(cart__user=locked.user).delete()
        transaction.on_commit(lambda: send_order_confirmation_email(locked))
    return True


def cancel_order(order, reason=''):
    from notifications.emails import send_order_status_email

    with transaction.atomic():
        locked = Order.objects.select_for_update().get(pk=order.pk)
        if locked.order_status not in (
            Order.OrderStatus.PENDING_PAYMENT,
            Order.OrderStatus.CONFIRMED,
        ):
            return False
        locked.order_status = Order.OrderStatus.CANCELLED
        if locked.payment_status == Order.PaymentStatus.PAID:
            locked.payment_status = Order.PaymentStatus.REFUND_REQUIRED
        if not locked.stock_restored:
            variant_ids = list(locked.items.values_list('variant_id', flat=True))
            variants = {
                v.pk: v
                for v in ProductVariant.objects.select_for_update()
                .filter(pk__in=variant_ids)
                .order_by('pk')
            }
            for item in locked.items.all():
                variant = variants.get(item.variant_id)
                if variant is not None:
                    variant.stock_quantity += item.quantity
                    variant.save(update_fields=['stock_quantity'])
            locked.stock_restored = True
            transaction.on_commit(invalidate_catalog_caches)
        locked.save(update_fields=['order_status', 'payment_status', 'stock_restored', 'updated_at'])
        if locked.order_status == Order.OrderStatus.CANCELLED and reason:
            transaction.on_commit(lambda: send_order_status_email(locked))
    return True
