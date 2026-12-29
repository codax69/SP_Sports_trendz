from django.contrib import admin

from .models import Payment, WebhookEvent


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ['order', 'gateway_order_id', 'gateway_payment_id', 'amount', 'status', 'created_at']
    list_filter = ['status']
    search_fields = ['gateway_order_id', 'gateway_payment_id', 'order__order_number']
    readonly_fields = [f.name for f in Payment._meta.fields]
    actions = None

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False


@admin.register(WebhookEvent)
class WebhookEventAdmin(admin.ModelAdmin):
    list_display = ['event_id', 'event_type', 'processed_at']
    list_filter = ['event_type']
    search_fields = ['event_id']
    readonly_fields = ['event_id', 'event_type', 'payload', 'processed_at']

    def has_add_permission(self, request):
        return False

    def has_change_permission(self, request, obj=None):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
