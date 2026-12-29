from django.urls import path

from . import views

urlpatterns = [
    path('auth/register/', views.RegisterView.as_view(), name='auth-register'),
    path('auth/login/', views.LoginView.as_view(), name='auth-login'),
    path('auth/logout/', views.LogoutView.as_view(), name='auth-logout'),
    path('auth/token/refresh/', views.TokenRefreshCookieView.as_view(), name='auth-token-refresh'),
    path('auth/password/forgot/', views.ForgotPasswordView.as_view(), name='auth-password-forgot'),
    path('auth/password/reset/', views.ResetPasswordView.as_view(), name='auth-password-reset'),
    path('auth/profile/', views.ProfileView.as_view(), name='auth-profile'),
    path('addresses/', views.AddressListCreateView.as_view(), name='address-list'),
    path('addresses/<int:pk>/', views.AddressDetailView.as_view(), name='address-detail'),
]
