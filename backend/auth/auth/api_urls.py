from django.db import connection
from django.urls import include, path
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(['GET'])
@permission_classes([AllowAny])
def health_check(request):
    with connection.cursor() as cursor:
        cursor.execute('SELECT 1')
    return Response({'status': 'ok'})


urlpatterns = [
    path('health/', health_check, name='api-health'),
    path('', include('accounts.urls')),
    path('', include('catalog.urls')),
    path('', include('cart.urls')),
    path('', include('orders.urls')),
    path('', include('payments.urls')),
    path('admin/', include('staff.urls')),
]
