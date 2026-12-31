from django.contrib.admin.models import LogEntry
from django.db import transaction
from django.utils.text import slugify
from rest_framework import serializers

from accounts.models import Address, User
from catalog.models import Category, Product, ProductImage, ProductVariant
from orders.models import Order, OrderItem
from payments.models import Payment, WebhookEvent


def unique_slug(model, name, exclude_pk=None):
    base = slugify(name) or 'item'
    slug = base
    counter = 2
    queryset = model.objects.all()
    if exclude_pk is not None:
        queryset = queryset.exclude(pk=exclude_pk)
    while queryset.filter(slug=slug).exists():
        slug = f'{base}-{counter}'
        counter += 1
    return slug


def unique_sku(product, size, color, exclude_pk=None):
    base = f'{product.slug}-{size}-{color}'.upper()
    base = ''.join(ch if ch.isalnum() or ch == '-' else '-' for ch in base)[:90]
    sku = base
    counter = 2
    queryset = ProductVariant.objects.all()
    if exclude_pk is not None:
        queryset = queryset.exclude(pk=exclude_pk)
    while queryset.filter(sku=sku).exists():
        suffix = f'-{counter}'
        sku = f'{base[:100 - len(suffix)]}{suffix}'
        counter += 1
    return sku


class AdminCategorySerializer(serializers.ModelSerializer):
    product_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = Category
        fields = ['id', 'name', 'slug', 'parent', 'image', 'is_active', 'product_count', 'created_at']
        extra_kwargs = {'slug': {'required': False, 'allow_blank': True}}

    def validate_parent(self, value):
        if value is None:
            return value
        instance = self.instance
        if instance and value.pk == instance.pk:
            raise serializers.ValidationError('A category cannot be its own parent.')
        parent = value
        while parent is not None:
            if instance and parent.pk == instance.pk:
                raise serializers.ValidationError('A category cannot be its own ancestor.')
            parent = parent.parent
        return value

    def create(self, validated_data):
        if not validated_data.get('slug'):
            validated_data['slug'] = unique_slug(Category, validated_data['name'])
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if validated_data.get('slug') == '':
            validated_data['slug'] = unique_slug(Category, validated_data.get('name', instance.name), instance.pk)
        return super().update(instance, validated_data)


class AdminProductImageSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProductImage
        fields = ['id', 'product', 'image_url', 'display_order', 'is_primary']
        validators = []

    def validate(self, attrs):
        product = attrs.get('product', getattr(self.instance, 'product', None))
        is_primary = attrs.get('is_primary', getattr(self.instance, 'is_primary', False))
        if is_primary and product is not None:
            existing = ProductImage.objects.filter(product=product, is_primary=True)
            if self.instance is not None:
                existing = existing.exclude(pk=self.instance.pk)
            if existing.exists():
                with transaction.atomic():
                    existing.update(is_primary=False)
        return super().validate(attrs)

    @transaction.atomic
    def create(self, validated_data):
        if validated_data.get('is_primary'):
            ProductImage.objects.filter(product=validated_data['product'], is_primary=True).update(
                is_primary=False
            )
        return super().create(validated_data)

    @transaction.atomic
    def update(self, instance, validated_data):
        if validated_data.get('is_primary') and not instance.is_primary:
            ProductImage.objects.filter(product=instance.product, is_primary=True).exclude(
                pk=instance.pk
            ).update(is_primary=False)
        return super().update(instance, validated_data)


class AdminVariantSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    product_name = serializers.CharField(source='product.name', read_only=True)

    class Meta:
        model = ProductVariant
        fields = [
            'id', 'product', 'product_name', 'size', 'color', 'sku',
            'stock_quantity', 'price_adjustment', 'price',
        ]
        extra_kwargs = {'sku': {'required': False, 'allow_blank': True}}

    def validate_stock_quantity(self, value):
        if value < 0:
            raise serializers.ValidationError('Stock cannot be negative.')
        return value

    def create(self, validated_data):
        if not validated_data.get('sku'):
            validated_data['sku'] = unique_sku(
                validated_data['product'], validated_data['size'], validated_data['color']
            )
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if validated_data.get('sku') == '':
            validated_data['sku'] = unique_sku(
                validated_data.get('product', instance.product),
                validated_data.get('size', instance.size),
                validated_data.get('color', instance.color),
                instance.pk,
            )
        return super().update(instance, validated_data)


class AdminProductSerializer(serializers.ModelSerializer):
    price = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)
    category_name = serializers.CharField(source='category.name', read_only=True)
    image = serializers.SerializerMethodField()
    variants = AdminVariantSerializer(many=True, read_only=True)
    images = AdminProductImageSerializer(many=True, read_only=True)

    class Meta:
        model = Product
        fields = [
            'id', 'name', 'slug', 'category', 'category_name', 'description',
            'base_price', 'discount_price', 'price', 'status', 'is_featured',
            'image', 'variants', 'images', 'created_at', 'updated_at',
        ]
        extra_kwargs = {'slug': {'required': False, 'allow_blank': True}}

    def get_image(self, obj):
        img = obj.primary_image()
        return img.image_url if img else None

    def validate(self, attrs):
        base_price = attrs.get('base_price', getattr(self.instance, 'base_price', None))
        discount_price = attrs.get('discount_price', getattr(self.instance, 'discount_price', None))
        if discount_price is not None and base_price is not None and discount_price > base_price:
            raise serializers.ValidationError(
                {'discount_price': 'Discount price cannot be higher than base price.'}
            )
        return attrs

    def create(self, validated_data):
        if not validated_data.get('slug'):
            validated_data['slug'] = unique_slug(Product, validated_data['name'])
        return super().create(validated_data)

    def update(self, instance, validated_data):
        if validated_data.get('slug') == '':
            validated_data['slug'] = unique_slug(
                Product, validated_data.get('name', instance.name), instance.pk
            )
        return super().update(instance, validated_data)


class AdminOrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = [
            'id', 'product', 'variant', 'name', 'sku', 'size', 'color',
            'unit_price', 'quantity', 'total', 'image_url',
        ]


class AdminOrderPaymentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Payment
        fields = [
            'id', 'gateway_order_id', 'gateway_payment_id', 'amount', 'status',
            'created_at', 'updated_at',
        ]


class AdminOrderSerializer(serializers.ModelSerializer):
    items = AdminOrderItemSerializer(many=True, read_only=True)
    payments = AdminOrderPaymentSerializer(many=True, read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    user_name = serializers.CharField(source='user.full_name', read_only=True)
    allowed_transitions = serializers.SerializerMethodField()
    is_cancellable = serializers.BooleanField(read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_number', 'user', 'user_email', 'user_name', 'is_cancellable',
            'subtotal', 'shipping_charge', 'tax_amount', 'total_amount',
            'payment_method', 'payment_status', 'order_status', 'allowed_transitions',
            'address_name', 'address_phone', 'address_line', 'address_city',
            'address_state', 'address_pincode', 'address_country',
            'idempotency_key', 'expires_at', 'stock_restored',
            'courier_name', 'tracking_number', 'tracking_url',
            'confirmed_at', 'created_at', 'updated_at',
            'items', 'payments',
        ]

    def get_allowed_transitions(self, obj):
        return obj.ALLOWED_TRANSITIONS.get(obj.order_status, [])


class AdminPaymentSerializer(serializers.ModelSerializer):
    order_number = serializers.CharField(source='order.order_number', read_only=True)
    customer_email = serializers.EmailField(source='order.user.email', read_only=True)

    class Meta:
        model = Payment
        fields = [
            'id', 'order', 'order_number', 'customer_email', 'gateway_order_id',
            'gateway_payment_id', 'amount', 'status', 'created_at', 'updated_at',
        ]
        read_only_fields = fields


class AdminWebhookEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = WebhookEvent
        fields = ['id', 'event_id', 'event_type', 'payload', 'processed_at']
        read_only_fields = fields


class AdminAddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            'id', 'name', 'phone', 'address', 'city', 'state', 'pincode',
            'country', 'is_default', 'created_at',
        ]
        read_only_fields = fields


class AdminCustomerSerializer(serializers.ModelSerializer):
    order_count = serializers.IntegerField(read_only=True)
    total_spent = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    address_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'full_name', 'email', 'phone', 'is_active', 'is_staff',
            'date_joined', 'last_login', 'order_count', 'total_spent', 'address_count',
        ]
        read_only_fields = fields


class AdminLogEntrySerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)
    action = serializers.CharField(source='get_action_flag_display', read_only=True)
    content_type = serializers.CharField(source='content_type.model', read_only=True)

    class Meta:
        model = LogEntry
        fields = [
            'id', 'action_time', 'user_email', 'action', 'content_type',
            'object_id', 'object_repr', 'change_message',
        ]
        read_only_fields = fields
