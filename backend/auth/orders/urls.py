from django.urls import path

from . import views

urlpatterns = [
    path('store/stats/', views.StoreStatsView.as_view(), name='store-stats'),
    path('checkout/preview/', views.CheckoutPreviewView.as_view(), name='checkout-preview'),
    path('orders/', views.OrderListCreateView.as_view(), name='order-list-create'),
    path('orders/<str:order_number>/', views.OrderDetailView.as_view(), name='order-detail'),
    path('orders/<str:order_number>/cancel/', views.OrderCancelView.as_view(), name='order-cancel'),
]
