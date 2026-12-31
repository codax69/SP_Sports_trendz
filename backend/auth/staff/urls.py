from django.urls import path

from . import views

urlpatterns = [
    path('login/', views.AdminLoginView.as_view(), name='admin-login'),
    path('dashboard/', views.AdminDashboardView.as_view(), name='admin-dashboard'),
    path('categories/', views.AdminCategoryListCreateView.as_view(), name='admin-category-list'),
    path('categories/<int:pk>/', views.AdminCategoryDetailView.as_view(), name='admin-category-detail'),
    path('products/', views.AdminProductListCreateView.as_view(), name='admin-product-list'),
    path('products/<int:pk>/', views.AdminProductDetailView.as_view(), name='admin-product-detail'),
    path('variants/', views.AdminVariantListCreateView.as_view(), name='admin-variant-list'),
    path('variants/<int:pk>/', views.AdminVariantDetailView.as_view(), name='admin-variant-detail'),
    path('product-images/', views.AdminProductImageListCreateView.as_view(), name='admin-image-list'),
    path('product-images/<int:pk>/', views.AdminProductImageDetailView.as_view(), name='admin-image-detail'),
    path('customers/', views.AdminCustomerListView.as_view(), name='admin-customer-list'),
    path('customers/<int:pk>/', views.AdminCustomerDetailView.as_view(), name='admin-customer-detail'),
    path('orders/', views.AdminOrderListView.as_view(), name='admin-order-list'),
    path('orders/<str:order_number>/', views.AdminOrderDetailView.as_view(), name='admin-order-detail'),
    path('orders/<str:order_number>/status/', views.AdminOrderStatusView.as_view(), name='admin-order-status'),
    path('orders/<str:order_number>/cancel/', views.AdminOrderCancelView.as_view(), name='admin-order-cancel'),
    path('orders/<str:order_number>/tracking/', views.AdminOrderTrackingView.as_view(), name='admin-order-tracking'),
    path('orders/<str:order_number>/mark-cod-paid/', views.AdminOrderMarkCodPaidView.as_view(), name='admin-order-mark-cod-paid'),
    path('orders/<str:order_number>/mark-refunded/', views.AdminOrderMarkRefundedView.as_view(), name='admin-order-mark-refunded'),
    path('payments/', views.AdminPaymentListView.as_view(), name='admin-payment-list'),
    path('payments/<int:pk>/', views.AdminPaymentDetailView.as_view(), name='admin-payment-detail'),
    path('webhook-events/', views.AdminWebhookEventListView.as_view(), name='admin-webhook-list'),
    path('audit-log/', views.AdminAuditLogView.as_view(), name='admin-audit-log'),
]
