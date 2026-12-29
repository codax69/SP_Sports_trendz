from django.urls import path

from . import views

urlpatterns = [
    path('payments/create-order/', views.CreateRazorpayOrderView.as_view(), name='payment-create-order'),
    path('payments/verify/', views.VerifyPaymentView.as_view(), name='payment-verify'),
    path('payments/webhook/', views.RazorpayWebhookView.as_view(), name='payment-webhook'),
]
