from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import Address, User


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, validators=[validate_password])

    class Meta:
        model = User
        fields = ['id', 'full_name', 'email', 'phone', 'password']
        read_only_fields = ['id']

    def create(self, validated_data):
        password = validated_data.pop('password')
        user = User(**validated_data)
        user.username = validated_data['email']
        user.set_password(password)
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'full_name', 'email', 'phone', 'is_staff']
        read_only_fields = ['id', 'is_staff']


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = [
            'id', 'name', 'phone', 'address', 'city', 'state',
            'pincode', 'country', 'is_default', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    def validate(self, attrs):
        is_default = attrs.get('is_default', False)
        if is_default and self.instance:
            Address.objects.filter(user=self.instance.user, is_default=True).exclude(
                pk=self.instance.pk
            ).update(is_default=False)
        elif is_default:
            user = self.context['request'].user
            Address.objects.filter(user=user, is_default=True).update(is_default=False)
        return attrs


class ForgotPasswordSerializer(serializers.Serializer):
    email = serializers.EmailField()


class ResetPasswordSerializer(serializers.Serializer):
    uid = serializers.CharField()
    token = serializers.CharField()
    new_password = serializers.CharField(validators=[validate_password])
