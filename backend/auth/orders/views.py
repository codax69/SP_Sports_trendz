from django.db.models import Count

from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.models import Address

from .models import Order
from .serializers import OrderSerializer
from .services import cancel_order, create_order, preview_checkout


class StoreStatsView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        delivered_orders = Order.objects.filter(order_status=Order.OrderStatus.DELIVERED)
        stats = delivered_orders.aggregate(
            happy_customers=Count('user', distinct=True),
            completed_orders=Count('pk'),
        )
        return Response(stats)


def get_user_address(user, address_id):
    try:
        address_id = int(address_id)
    except (TypeError, ValueError):
        raise ValidationError({'address_id': 'A valid address id is required.'})
    address = Address.objects.filter(pk=address_id, user=user).first()
    if address is None:
        raise ValidationError({'address_id': 'Address not found.'})
    return address


class CheckoutPreviewView(APIView):
    def post(self, request):
        address = get_user_address(request.user, request.data.get('address_id'))
        return Response(preview_checkout(request.user, address))


class OrderListCreateView(generics.ListCreateAPIView):
    serializer_class = OrderSerializer
    throttle_scope = 'order_create'

    def get_throttles(self):
        if self.request.method == 'POST':
            return super().get_throttles()
        return []

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items')

    def create(self, request, *args, **kwargs):
        address = get_user_address(request.user, request.data.get('address_id'))
        payment_method = request.data.get('payment_method')
        raw_key = request.data.get('idempotency_key')
        if raw_key is not None and not isinstance(raw_key, str):
            raise ValidationError({'idempotency_key': 'Idempotency key must be a string.'})
        idempotency_key = raw_key.strip() if isinstance(raw_key, str) else None
        if idempotency_key and len(idempotency_key) > 120:
            raise ValidationError({'idempotency_key': 'Idempotency key must be at most 120 characters.'})
        order, existed = create_order(request.user, address, payment_method, idempotency_key or None)
        code = status.HTTP_200_OK if existed else status.HTTP_201_CREATED
        return Response(self.get_serializer(order).data, status=code)


class OrderDetailView(generics.RetrieveAPIView):
    serializer_class = OrderSerializer
    lookup_field = 'order_number'

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user).prefetch_related('items')


class OrderCancelView(APIView):
    def post(self, request, order_number):
        order = Order.objects.filter(user=request.user, order_number=order_number).first()
        if order is None:
            return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)
        if not order.is_cancellable:
            return Response(
                {'detail': 'This order cannot be cancelled.'}, status=status.HTTP_400_BAD_REQUEST
            )
        cancel_order(order, reason='cancelled by customer')
        order.refresh_from_db()
        return Response(self.get_serializer_class()(order).data)

    def get_serializer_class(self):
        return OrderSerializer
