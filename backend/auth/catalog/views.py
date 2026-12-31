from decimal import Decimal, InvalidOperation

from django.db.models import DecimalField, Exists, OuterRef, Q
from django.db.models.functions import Coalesce
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .cache import category_tree_cache, product_detail_cache, product_list_cache
from .models import Category, Product, ProductVariant
from .serializers import CategorySerializer, ProductDetailSerializer, ProductListSerializer


def _build_category_index():
    """Fetch all active categories in one query and build parent->children & lookup maps."""
    categories = list(Category.objects.filter(is_active=True).order_by('name'))
    by_id = {}
    by_slug = {}
    children_map = {}
    for cat in categories:
        cat._active_children = []
        by_id[cat.pk] = cat
        by_slug[cat.slug] = cat
        children_map.setdefault(cat.parent_id, []).append(cat)
    for cat in categories:
        cat._active_children = children_map.get(cat.pk, [])
    roots = children_map.get(None, [])
    return roots, by_id, by_slug


def _collect_descendant_ids(root, children_by_id=None):
    ids = [root.pk]
    for child in getattr(root, '_active_children', []):
        ids.extend(_collect_descendant_ids(child))
    return ids


class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def list(self, request, *args, **kwargs):
        cached = category_tree_cache.get('tree')
        if cached is not None:
            return Response(cached)
        roots, _, _ = _build_category_index()
        data = self.get_serializer(roots, many=True).data
        category_tree_cache.set('tree', data)
        return Response(data)


class ProductFilterOptionsView(generics.GenericAPIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, *args, **kwargs):
        available_variants = ProductVariant.objects.filter(
            product__status=Product.Status.ACTIVE,
            stock_quantity__gt=0,
        )
        sizes = (
            available_variants.order_by()
            .values_list('size', flat=True)
            .distinct()
            .order_by('size')
        )
        colors = (
            available_variants.order_by()
            .values_list('color', flat=True)
            .distinct()
            .order_by('color')
        )
        return Response({'sizes': list(sizes), 'colors': list(colors)})


class ProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def list(self, request, *args, **kwargs):
        cache_key = tuple(sorted(
            (k, tuple(sorted(vals)))
            for k, vals in request.query_params.lists()
        ))
        cached = product_list_cache.get(cache_key)
        if cached is not None:
            return Response(cached)
        response = super().list(request, *args, **kwargs)
        product_list_cache.set(cache_key, response.data)
        return response

    def get_queryset(self):
        params = self.request.query_params
        qs = (
            Product.objects.filter(status=Product.Status.ACTIVE)
            .select_related('category')
            .prefetch_related('images')
            .annotate(
                effective_price_value=Coalesce(
                    'discount_price',
                    'base_price',
                    output_field=DecimalField(max_digits=10, decimal_places=2),
                )
            )
        )

        search = params.get('search', '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))

        category = params.get('category', '').strip()
        if category:
            _, by_id, by_slug = _build_category_index()
            cat = by_id.get(int(category)) if category.isdigit() else by_slug.get(category)
            descendant_ids = _collect_descendant_ids(cat) if cat else []
            qs = qs.filter(category_id__in=descendant_ids)

        size = params.get('size', '').strip()
        if size:
            qs = qs.filter(
                Exists(ProductVariant.objects.filter(product=OuterRef('pk'), size__iexact=size))
            )
        color = params.get('color', '').strip()
        if color:
            qs = qs.filter(
                Exists(ProductVariant.objects.filter(product=OuterRef('pk'), color__iexact=color))
            )

        try:
            min_price = params.get('min_price')
            max_price = params.get('max_price')
            if min_price:
                qs = qs.filter(effective_price_value__gte=Decimal(str(min_price)))
            if max_price:
                qs = qs.filter(effective_price_value__lte=Decimal(str(max_price)))
        except (InvalidOperation, ValueError, TypeError):
            raise ValidationError({'price': 'Invalid price filter.'})

        featured = params.get('featured')
        if featured in ('true', 'True', '1'):
            qs = qs.filter(is_featured=True)

        sort = params.get('sort', 'newest')
        sort_map = {
            'newest': '-created_at',
            'price_asc': 'effective_price_value',
            'price_desc': '-effective_price_value',
            'name': 'name',
        }
        if sort not in sort_map:
            raise ValidationError({'sort': 'Invalid sort option.'})
        return qs.order_by(sort_map[sort], 'id')


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'
    queryset = Product.objects.filter(status=Product.Status.ACTIVE).prefetch_related(
        'variants', 'images'
    )

    def retrieve(self, request, *args, **kwargs):
        slug = kwargs.get(self.lookup_field)
        cached = product_detail_cache.get(slug)
        if cached is not None:
            return Response(cached)
        response = super().retrieve(request, *args, **kwargs)
        product_detail_cache.set(slug, response.data)
        return response
