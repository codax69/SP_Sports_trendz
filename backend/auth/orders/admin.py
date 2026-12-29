from django.contrib import admin, messages
from django.core.exceptions import ValidationError
from django.db import transaction
from django.utils import timezone

from notifications.emails import send_order_status_email

from .models import Order, OrderItem
from .services import cancel_order


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ['name', 'sku', 'size', 'color', 'unit_price', 'quantity', 'total', 'image_url']
    can_delete = False


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = [
        'order_number', 'user', 'payment_method', 'payment_status',
        'order_status', 'total_amount', 'created_at',
    ]
    list_filter = ['order_status', 'payment_status', 'payment_method', 'created_at']
    search_fields = ['order_number', 'user__email', 'address_name', 'tracking_number']
    readonly_fields = [
        'order_number', 'user', 'subtotal', 'shipping_charge', 'tax_amount',
        'total_amount', 'payment_method', 'idempotency_key', 'expires_at',
        'address_name', 'address_phone', 'address_line', 'address_city',
        'address_state', 'address_pincode', 'address_country', 'confirmed_at',
        'created_at', 'updated_at',
    ]
    inlines = [OrderItemInline]
    actions = ['mark_cod_paid', 'cancel_selected_orders']

    def save_model(self, request, obj, form, change):
        if change:
            old = Order.objects.get(pk=obj.pk)
            if obj.order_status != old.order_status:
                allowed = old.ALLOWED_TRANSITIONS.get(old.order_status, [])
                if obj.order_status not in allowed:
                    raise ValidationError(
                        f'Cannot move order from {old.get_order_status_display()} '
                        f'to {obj.get_order_status_display()}.'
                    )
                if obj.order_status == Order.OrderStatus.CANCELLED:
                    cancel_order(old, reason='cancelled in admin')
                    self.log_change(request, old, 'Cancelled order and restored stock.')
                    return
                if obj.order_status == Order.OrderStatus.CONFIRMED:
                    obj.confirmed_at = timezone.now()
                transaction.on_commit(lambda: send_order_status_email(obj))
        super().save_model(request, obj, form, change)

    @admin.action(description='Mark selected COD orders as paid')
    def mark_cod_paid(self, request, queryset):
        updated = 0
        for order in queryset.filter(
            payment_method=Order.PaymentMethod.COD,
            payment_status=Order.PaymentStatus.COD_PENDING,
            order_status=Order.OrderStatus.CONFIRMED,
        ):
            order.payment_status = Order.PaymentStatus.PAID
            order.save(update_fields=['payment_status', 'updated_at'])
            self.log_change(request, order, 'Marked COD payment as paid.')
            updated += 1
        self.message_user(request, f'{updated} COD order(s) marked as paid.', messages.SUCCESS)

    @admin.action(description='Cancel selected orders and restore stock')
    def cancel_selected_orders(self, request, queryset):
        count = 0
        for order in queryset:
            if cancel_order(order, reason='cancelled in admin'):
                self.log_change(request, order, 'Cancelled order and restored stock.')
                count += 1
        self.message_user(request, f'{count} order(s) cancelled.', messages.SUCCESS)
