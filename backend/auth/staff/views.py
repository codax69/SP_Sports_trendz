from auth.pagination import ApiPagination
from django.contrib.auth import authenticate
from django.contrib.admin.models import ADDITION, CHANGE, DELETION, LogEntry
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db.models import ProtectedError
from django.core.validators import URLValidator
from django.db import transaction
from django.db.models import Count, Q, Sum
from django.utils import timezone
from notifications.emails import send_order_status_email
from orders.models import Order
from orders.services import cancel_order
from payments.models import Payment, WebhookEvent
from rest_framework import generics, status

from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny, BasePermission
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from accounts.models import User
from accounts.serializers import UserSerializer
from accounts.views import _set_refresh_cookie
from catalog.cache import invalidate_catalog_caches
from catalog.models import Category, Product, ProductImage, ProductVariant

from .audit import log_staff_action
from .serializers import (
    AdminAddressSerializer,
    AdminCategorySerializer,
    AdminCustomerSerializer,
    AdminLogEntrySerializer,
    AdminOrderSerializer,
    AdminPaymentSerializer,
    AdminProductImageSerializer,
    AdminProductSerializer,
    AdminVariantSerializer,
    AdminWebhookEventSerializer,
)


class IsSuperUser(BasePermission):
    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_staff
            and request.user.is_superuser
        )


class StaffBaseView:
    permission_classes = [IsSuperUser]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'staff'


class AdminLoginView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = 'login'

    def post(self, request):
        raw_identifier = request.data.get('email') or request.data.get('username')
        raw_password = request.data.get('password')
        identifier = raw_identifier.strip() if isinstance(raw_identifier, str) else ''
        password = raw_password if isinstance(raw_password, str) else ''
        if not identifier or not password:
            return Response({'detail': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)
        matched = User.objects.filter(
            Q(email__iexact=identifier) | Q(username__iexact=identifier)
        ).first()
        auth_username = matched.username if matched else identifier
        user = authenticate(request, username=auth_username, password=password)
        if user is None or not user.is_active:
            return Response({'detail': 'Invalid credentials.'}, status=status.HTTP_401_UNAUTHORIZED)
        if not (user.is_staff and user.is_superuser):
            return Response({'detail': 'Superuser access is required.'}, status=status.HTTP_403_FORBIDDEN)
        refresh = RefreshToken.for_user(user)
        response = Response({
            'access': str(refresh.access_token),
            'user': UserSerializer(user).data,
        })
        _set_refresh_cookie(response, refresh)
        return response


def parse_bool(value, field):
    if value is None:
        return None
    normalized = str(value).strip().lower()
    if normalized in ('true', '1', 'yes'):
        return True
    if normalized in ('false', '0', 'no'):
        return False
    raise ValidationError({field: 'Expected true or false.'})


def safe_url(value, field):
    if not value:
        return ''
    try:
        URLValidator(schemes=['http', 'https'])(value)
    except DjangoValidationError:
        raise ValidationError({field: 'Enter a valid http or https URL.'})
    return value


def delete_or_conflict(request, instance, message):
    try:
        with transaction.atomic():
            log_staff_action(request, instance, message, DELETION)
            instance.delete()
    except ProtectedError:
        return Response(
            {'detail': 'This record is referenced by other records and cannot be deleted.'},
            status=status.HTTP_409_CONFLICT,
        )
    return Response(status=status.HTTP_204_NO_CONTENT)


class AdminDashboardView(StaffBaseView, generics.GenericAPIView):
    def get(self, request):
        orders = Order.objects.all()
        today = timezone.now().date()
        paid_revenue = orders.filter(payment_status=Order.PaymentStatus.PAID).aggregate(
            total=Sum('total_amount')
        )['total'] or 0
        cod_pending_total = orders.filter(payment_status=Order.PaymentStatus.COD_PENDING).aggregate(
            total=Sum('total_amount')
        )['total'] or 0
        today_orders = orders.filter(created_at__date=today)
        low_stock = ProductVariant.objects.select_related('product').filter(stock_quantity__lte=5)
        statuses = {
            key: orders.filter(order_status=key).count()
            for key in Order.OrderStatus.values
        }
        return Response({
            'paid_revenue': paid_revenue,
            'pending_cod_total': cod_pending_total,
            'today_revenue': today_orders.filter(payment_status=Order.PaymentStatus.PAID).aggregate(
                total=Sum('total_amount')
            )['total'] or 0,
            'order_count': orders.count(),
            'today_orders': today_orders.count(),
            'pending_payment_count': statuses[Order.OrderStatus.PENDING_PAYMENT],
            'cod_pending_count': orders.filter(
                payment_status=Order.PaymentStatus.COD_PENDING,
                order_status=Order.OrderStatus.CONFIRMED,
            ).count(),
            'refund_required_count': orders.filter(
                payment_status=Order.PaymentStatus.REFUND_REQUIRED
            ).count(),
            'customer_count': User.objects.filter(is_staff=False).count(),
            'product_count': Product.objects.count(),
            'low_stock_count': low_stock.count(),
            'orders_by_status': statuses,
            'recent_orders': AdminOrderSerializer(
                orders.select_related('user').prefetch_related('items', 'payments')[:5],
                many=True,
            ).data,
            'low_stock_variants': AdminVariantSerializer(
                low_stock.order_by('stock_quantity')[:8], many=True
            ).data,
        })


class AdminCategoryListCreateView(StaffBaseView, generics.ListCreateAPIView):
    serializer_class = AdminCategorySerializer

    def get_queryset(self):
        queryset = Category.objects.annotate(product_count=Count('products'))
        is_active = parse_bool(self.request.query_params.get('is_active'), 'is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)
        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(slug__icontains=search))
        return queryset.order_by('name')

    def perform_create(self, serializer):
        category = serializer.save()
        log_staff_action(self.request, category, 'Created category.', ADDITION)


class AdminCategoryDetailView(StaffBaseView, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminCategorySerializer
    queryset = Category.objects.annotate(product_count=Count('products'))

    def perform_update(self, serializer):
        category = serializer.save()
        log_staff_action(self.request, category, 'Updated category.', CHANGE)

    def destroy(self, request, *args, **kwargs):
        return delete_or_conflict(request, self.get_object(), 'Deleted category.')


class AdminProductListCreateView(StaffBaseView, generics.ListCreateAPIView):
    serializer_class = AdminProductSerializer

    def get_queryset(self):
        queryset = Product.objects.select_related('category').prefetch_related('variants', 'images')
        params = self.request.query_params
        search = params.get('search', '').strip()
        if search:
            queryset = queryset.filter(Q(name__icontains=search) | Q(slug__icontains=search))
        category = params.get('category', '').strip()
        if category:
            if category.isdigit():
                queryset = queryset.filter(category_id=int(category))
            else:
                queryset = queryset.filter(category__slug=category)
        product_status = params.get('status', '').strip()
        if product_status:
            if product_status not in Product.Status.values:
                raise ValidationError({'status': 'Invalid status.'})
            queryset = queryset.filter(status=product_status)
        featured = parse_bool(params.get('featured'), 'featured')
        if featured is not None:
            queryset = queryset.filter(is_featured=featured)
        return queryset.order_by('-created_at')

    def perform_create(self, serializer):
        product = serializer.save()
        log_staff_action(self.request, product, 'Created product.', ADDITION)


class AdminProductDetailView(StaffBaseView, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminProductSerializer
    queryset = Product.objects.select_related('category').prefetch_related('variants', 'images')

    def perform_update(self, serializer):
        product = serializer.save()
        log_staff_action(self.request, product, 'Updated product.', CHANGE)

    def destroy(self, request, *args, **kwargs):
        return delete_or_conflict(request, self.get_object(), 'Deleted product.')


class AdminVariantListCreateView(StaffBaseView, generics.ListCreateAPIView):
    serializer_class = AdminVariantSerializer

    def get_queryset(self):
        queryset = ProductVariant.objects.select_related('product')
        params = self.request.query_params
        product = params.get('product', '').strip()
        if product:
            if product.isdigit():
                queryset = queryset.filter(product_id=int(product))
            else:
                queryset = queryset.filter(product__slug=product)
        low_stock = parse_bool(params.get('low_stock'), 'low_stock')
        if low_stock:
            queryset = queryset.filter(stock_quantity__lte=5)
        search = params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(sku__icontains=search)
                | Q(size__icontains=search)
                | Q(color__icontains=search)
                | Q(product__name__icontains=search)
            )
        return queryset.order_by('product__name', 'size', 'color')

    def perform_create(self, serializer):
        variant = serializer.save()
        log_staff_action(self.request, variant, 'Created product variant.', ADDITION)


class AdminVariantDetailView(StaffBaseView, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminVariantSerializer
    queryset = ProductVariant.objects.select_related('product')

    def perform_update(self, serializer):
        variant = serializer.save()
        log_staff_action(self.request, variant, 'Updated product variant.', CHANGE)

    def destroy(self, request, *args, **kwargs):
        return delete_or_conflict(request, self.get_object(), 'Deleted product variant.')


class AdminProductImageListCreateView(StaffBaseView, generics.ListCreateAPIView):
    serializer_class = AdminProductImageSerializer

    def get_queryset(self):
        queryset = ProductImage.objects.select_related('product')
        product = self.request.query_params.get('product', '').strip()
        if product:
            if product.isdigit():
                queryset = queryset.filter(product_id=int(product))
            else:
                queryset = queryset.filter(product__slug=product)
        return queryset

    def perform_create(self, serializer):
        image = serializer.save()
        log_staff_action(self.request, image, 'Added product image.', ADDITION)


class AdminProductImageDetailView(StaffBaseView, generics.RetrieveUpdateDestroyAPIView):
    serializer_class = AdminProductImageSerializer
    queryset = ProductImage.objects.select_related('product')

    def perform_update(self, serializer):
        image = serializer.save()
        log_staff_action(self.request, image, 'Updated product image.', CHANGE)

    def destroy(self, request, *args, **kwargs):
        return delete_or_conflict(request, self.get_object(), 'Deleted product image.')


class AdminCustomerListView(StaffBaseView, generics.ListAPIView):
    serializer_class = AdminCustomerSerializer

    def get_queryset(self):
        queryset = User.objects.annotate(
            order_count=Count('orders', distinct=True),
            address_count=Count('addresses', distinct=True),
            total_spent=Sum('orders__total_amount', filter=Q(orders__payment_status=Order.PaymentStatus.PAID)),
        ).filter(is_staff=False)
        search = self.request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(email__icontains=search)
                | Q(full_name__icontains=search)
                | Q(phone__icontains=search)
            )
        is_active = parse_bool(self.request.query_params.get('is_active'), 'is_active')
        if is_active is not None:
            queryset = queryset.filter(is_active=is_active)
        return queryset.order_by('-date_joined')


class AdminCustomerDetailView(StaffBaseView, generics.RetrieveAPIView):
    serializer_class = AdminCustomerSerializer

    def get_queryset(self):
        return User.objects.annotate(
            order_count=Count('orders', distinct=True),
            address_count=Count('addresses', distinct=True),
            total_spent=Sum('orders__total_amount', filter=Q(orders__payment_status=Order.PaymentStatus.PAID)),
        )

    def retrieve(self, request, *args, **kwargs):
        customer = self.get_object()
        data = self.get_serializer(customer).data
        data['addresses'] = AdminAddressSerializer(customer.addresses.all(), many=True).data
        data['recent_orders'] = AdminOrderSerializer(
            customer.orders.select_related('user').prefetch_related('items', 'payments')[:10],
            many=True,
        ).data
        return Response(data)


class AdminOrderListView(StaffBaseView, generics.ListAPIView):
    serializer_class = AdminOrderSerializer

    def get_queryset(self):
        queryset = Order.objects.select_related('user').prefetch_related('items', 'payments')
        params = self.request.query_params
        search = params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(order_number__icontains=search)
                | Q(user__email__icontains=search)
                | Q(user__full_name__icontains=search)
                | Q(address_name__icontains=search)
                | Q(tracking_number__icontains=search)
            )
        order_status = params.get('order_status', '').strip()
        if order_status:
            if order_status not in Order.OrderStatus.values:
                raise ValidationError({'order_status': 'Invalid order status.'})
            queryset = queryset.filter(order_status=order_status)
        payment_status = params.get('payment_status', '').strip()
        if payment_status:
            if payment_status not in Order.PaymentStatus.values:
                raise ValidationError({'payment_status': 'Invalid payment status.'})
            queryset = queryset.filter(payment_status=payment_status)
        payment_method = params.get('payment_method', '').strip()
        if payment_method:
            if payment_method not in Order.PaymentMethod.values:
                raise ValidationError({'payment_method': 'Invalid payment method.'})
            queryset = queryset.filter(payment_method=payment_method)
        return queryset


class AdminOrderDetailView(StaffBaseView, generics.RetrieveAPIView):
    serializer_class = AdminOrderSerializer
    queryset = Order.objects.select_related('user').prefetch_related('items', 'payments')
    lookup_field = 'order_number'
    lookup_url_kwarg = 'order_number'


class AdminOrderActionBase(StaffBaseView):
    queryset = Order.objects.select_related('user').prefetch_related('items', 'payments')
    lookup_field = 'order_number'
    lookup_url_kwarg = 'order_number'
    serializer_class = AdminOrderSerializer


class AdminOrderStatusView(AdminOrderActionBase, generics.GenericAPIView):
    def post(self, request, order_number):
        order = self.get_object()
        target = request.data.get('order_status')
        if target not in Order.OrderStatus.values:
            raise ValidationError({'order_status': 'Invalid order status.'})
        allowed = order.ALLOWED_TRANSITIONS.get(order.order_status, [])
        if target not in allowed:
            raise ValidationError({
                'order_status': (
                    f'Cannot move order from {order.get_order_status_display()} '
                    f'to {Order.OrderStatus(target).label}.'
                )
            })
        if target == Order.OrderStatus.CANCELLED:
            if not cancel_order(order, reason='cancelled in admin'):
                raise ValidationError({'order_status': 'Order cannot be cancelled.'})
            log_staff_action(request, order, f'Cancelled order and restored stock.')
        else:
            with transaction.atomic():
                locked = Order.objects.select_for_update().get(pk=order.pk)
                locked.order_status = target
                if target == Order.OrderStatus.CONFIRMED:
                    locked.confirmed_at = timezone.now()
                    locked.expires_at = None
                locked.save(
                    update_fields=['order_status', 'confirmed_at', 'expires_at', 'updated_at']
                )
            transaction.on_commit(lambda: send_order_status_email(order))
            log_staff_action(request, order, f'Moved order to {Order.OrderStatus(target).label}.')
        order.refresh_from_db()
        return Response(self.get_serializer(order).data)


class AdminOrderCancelView(AdminOrderActionBase, generics.GenericAPIView):
    def post(self, request, order_number):
        order = self.get_object()
        if not order.is_cancellable:
            raise ValidationError({'detail': 'Only orders in Pending Payment or Confirmed can be cancelled.'})
        if not cancel_order(order, reason='cancelled in admin'):
            raise ValidationError({'detail': 'Order cannot be cancelled.'})
        log_staff_action(request, order, 'Cancelled order and restored stock.')
        order.refresh_from_db()
        return Response(self.get_serializer(order).data)


class AdminOrderTrackingView(AdminOrderActionBase, generics.GenericAPIView):
    def put(self, request, order_number):
        order = self.get_object()
        courier = str(request.data.get('courier_name', '')).strip()
        tracking_number = str(request.data.get('tracking_number', '')).strip()
        tracking_url = safe_url(str(request.data.get('tracking_url', '')).strip(), 'tracking_url')
        order.courier_name = courier[:100]
        order.tracking_number = tracking_number[:100]
        order.tracking_url = tracking_url
        order.save(update_fields=['courier_name', 'tracking_number', 'tracking_url', 'updated_at'])
        log_staff_action(
            request,
            order,
            f'Updated shipment details: courier={courier or "-"}, tracking={tracking_number or "-"}.',
        )
        if order.order_status == Order.OrderStatus.SHIPPED:
            transaction.on_commit(lambda: send_order_status_email(order))
        return Response(self.get_serializer(order).data)


class AdminOrderMarkCodPaidView(AdminOrderActionBase, generics.GenericAPIView):
    def post(self, request, order_number):
        order = self.get_object()
        if (
            order.payment_method != Order.PaymentMethod.COD
            or order.payment_status != Order.PaymentStatus.COD_PENDING
            or order.order_status != Order.OrderStatus.CONFIRMED
        ):
            raise ValidationError(
                {'detail': 'Only confirmed COD orders with COD Pending payment can be marked paid.'}
            )
        order.payment_status = Order.PaymentStatus.PAID
        order.save(update_fields=['payment_status', 'updated_at'])
        log_staff_action(request, order, 'Marked COD payment as paid.')
        return Response(self.get_serializer(order).data)


class AdminOrderMarkRefundedView(AdminOrderActionBase, generics.GenericAPIView):
    def post(self, request, order_number):
        order = self.get_object()
        if order.payment_status not in (
            Order.PaymentStatus.REFUND_REQUIRED,
            Order.PaymentStatus.PAID,
        ):
            raise ValidationError(
                {'detail': 'Only paid or refund-required orders can be marked refunded.'}
            )
        order.payment_status = Order.PaymentStatus.REFUNDED
        order.save(update_fields=['payment_status', 'updated_at'])
        log_staff_action(request, order, 'Marked order payment as refunded.')
        return Response(self.get_serializer(order).data)


class AdminPaymentListView(StaffBaseView, generics.ListAPIView):
    serializer_class = AdminPaymentSerializer

    def get_queryset(self):
        queryset = Payment.objects.select_related('order', 'order__user')
        params = self.request.query_params
        payment_status = params.get('status', '').strip()
        if payment_status:
            if payment_status not in Payment.Status.values:
                raise ValidationError({'status': 'Invalid payment status.'})
            queryset = queryset.filter(status=payment_status)
        search = params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(order__order_number__icontains=search)
                | Q(gateway_order_id__icontains=search)
                | Q(gateway_payment_id__icontains=search)
            )
        return queryset.order_by('-created_at')


class AdminPaymentDetailView(StaffBaseView, generics.RetrieveAPIView):
    serializer_class = AdminPaymentSerializer
    queryset = Payment.objects.select_related('order', 'order__user')


class AdminWebhookEventListView(StaffBaseView, generics.ListAPIView):
    serializer_class = AdminWebhookEventSerializer

    def get_queryset(self):
        queryset = WebhookEvent.objects.all().order_by('-processed_at')
        event_type = self.request.query_params.get('event_type', '').strip()
        if event_type:
            queryset = queryset.filter(event_type=event_type)
        return queryset


class AdminAuditLogView(StaffBaseView, generics.GenericAPIView):
    def get(self, request):
        queryset = LogEntry.objects.select_related('user', 'content_type').order_by('-action_time')
        search = request.query_params.get('search', '').strip()
        if search:
            queryset = queryset.filter(
                Q(object_repr__icontains=search) | Q(change_message__icontains=search)
            )
        model = request.query_params.get('model', '').strip()
        if model:
            queryset = queryset.filter(content_type__model=model)
        paginator = ApiPagination()
        page = paginator.paginate_queryset(queryset, request)
        serializer = AdminLogEntrySerializer(page, many=True)
        return paginator.get_paginated_response(serializer.data)
