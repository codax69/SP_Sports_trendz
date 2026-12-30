from django.db import transaction
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Product, ProductVariant

from .models import Cart, CartItem
from .serializers import CartItemSerializer, CartSerializer


def get_or_create_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


class CartView(APIView):
    def get(self, request):
        cart = (
            Cart.objects.filter(user=request.user)
            .prefetch_related('items__variant__product__images')
            .first()
        )
        if cart is None:
            cart = get_or_create_cart(request.user)
        return Response(CartSerializer(cart).data)


class CartItemView(generics.CreateAPIView):
    serializer_class = CartItemSerializer

    def create(self, request, *args, **kwargs):
        variant_id = request.data.get('variant_id') or request.data.get('variant')
        quantity = request.data.get('quantity', 1)
        try:
            quantity = int(quantity)
            variant_id = int(variant_id)
        except (TypeError, ValueError):
            raise ValidationError({'detail': 'Invalid variant_id or quantity.'})
        if quantity < 1:
            raise ValidationError({'quantity': 'Quantity must be at least 1.'})

        with transaction.atomic():
            variant = ProductVariant.objects.select_for_update().filter(
                pk=variant_id, product__status=Product.Status.ACTIVE
            ).first()
            if variant is None:
                raise ValidationError({'variant_id': 'Variant not found.'})
            cart = get_or_create_cart(request.user)
            existing = CartItem.objects.select_for_update().filter(
                cart=cart, variant=variant
            ).first()
            total_quantity = quantity + (existing.quantity if existing else 0)
            if total_quantity > variant.stock_quantity:
                raise ValidationError({'quantity': 'Requested quantity exceeds available stock.'})
            if existing:
                existing.quantity = total_quantity
                existing.save()
                item = existing
            else:
                item = CartItem.objects.create(cart=cart, variant=variant, quantity=quantity)
        return Response(CartItemSerializer(item).data, status=status.HTTP_201_CREATED)


class CartItemDetailView(generics.RetrieveUpdateDestroyAPIView):
    serializer_class = CartItemSerializer
    http_method_names = ['put', 'delete', 'head', 'options']

    def get_queryset(self):
        return CartItem.objects.filter(cart__user=self.request.user).select_related(
            'variant', 'variant__product'
        )

    def put(self, request, *args, **kwargs):
        item = self.get_object()
        quantity = request.data.get('quantity')
        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            raise ValidationError({'quantity': 'A valid integer quantity is required.'})
        if quantity < 1:
            raise ValidationError({'quantity': 'Quantity must be at least 1.'})
        with transaction.atomic():
            variant = ProductVariant.objects.select_for_update().get(pk=item.variant_id)
            if quantity > variant.stock_quantity:
                raise ValidationError({'quantity': 'Requested quantity exceeds available stock.'})
            item.quantity = quantity
            item.save()
        return Response(self.get_serializer(item).data)
