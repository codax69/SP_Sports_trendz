from django.db.models import FloatField, Q
from django.db.models.functions import Coalesce
from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError

from .models import Category, Product
from .serializers import CategorySerializer, ProductDetailSerializer, ProductListSerializer


class CategoryListView(generics.ListAPIView):
    serializer_class = CategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None

    def get_queryset(self):
        return Category.objects.filter(is_active=True, parent__isnull=True).prefetch_related(
            'children'
        )


class ProductListView(generics.ListAPIView):
    serializer_class = ProductListSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        params = self.request.query_params
        qs = (
            Product.objects.filter(status=Product.Status.ACTIVE)
            .select_related('category')
            .annotate(effective_price_value=Coalesce('discount_price', 'base_price', output_field=FloatField()))
        )

        search = params.get('search', '').strip()
        if search:
            qs = qs.filter(Q(name__icontains=search) | Q(description__icontains=search))

        category = params.get('category', '').strip()
        if category:
            if category.isdigit():
                cat = Category.objects.filter(pk=int(category), is_active=True).first()
                descendant_ids = []
                if cat:
                    descendant_ids = self._descendant_ids(cat)
                qs = qs.filter(category_id__in=descendant_ids)
            else:
                cat = Category.objects.filter(slug=category, is_active=True).first()
                descendant_ids = self._descendant_ids(cat) if cat else []
                qs = qs.filter(category_id__in=descendant_ids)

        size = params.get('size', '').strip()
        if size:
            qs = qs.filter(variants__size__iexact=size)
        color = params.get('color', '').strip()
        if color:
            qs = qs.filter(variants__color__iexact=color)

        try:
            min_price = params.get('min_price')
            max_price = params.get('max_price')
            if min_price:
                qs = qs.filter(effective_price_value__gte=float(min_price))
            if max_price:
                qs = qs.filter(effective_price_value__lte=float(max_price))
        except (ValueError, TypeError):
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
        return qs.order_by(sort_map[sort], 'id').distinct()

    def _descendant_ids(self, category):
        ids = [category.pk]
        children = list(category.children.filter(is_active=True))
        for child in children:
            ids.extend(self._descendant_ids(child))
        return ids


class ProductDetailView(generics.RetrieveAPIView):
    serializer_class = ProductDetailSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = 'slug'
    queryset = Product.objects.filter(status=Product.Status.ACTIVE).prefetch_related(
        'variants', 'images'
    )
