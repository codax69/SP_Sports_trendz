from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Address, User


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = ['email', 'full_name', 'phone', 'is_staff', 'is_active']
    search_fields = ['email', 'full_name', 'phone']
    ordering = ['email']
    fieldsets = UserAdmin.fieldsets + (('Profile', {'fields': ('full_name', 'phone')}),)
    add_fieldsets = UserAdmin.add_fieldsets + (('Profile', {'fields': ('full_name', 'phone')}),)


@admin.register(Address)
class AddressAdmin(admin.ModelAdmin):
    list_display = ['name', 'user', 'city', 'pincode', 'is_default']
    list_filter = ['is_default', 'country']
    search_fields = ['name', 'phone', 'city', 'pincode']
