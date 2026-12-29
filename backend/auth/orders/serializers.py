from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ['id', 'name', 'sku', 'size', 'color', 'unit_price', 'quantity', 'total', 'image_url']


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    is_cancellable = serializers.BooleanField(read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'subtotal', 'shipping_charge', 'tax_amount',
            'total_amount', 'payment_method', 'payment_status', 'order_status',
            'address_name', 'address_phone', 'address_line', 'address_city',
            'address_state', 'address_pincode', 'address_country', 'expires_at',
            'courier_name', 'tracking_number', 'tracking_url', 'is_cancellable',
            'created_at', 'updated_at', 'items',
        ]
