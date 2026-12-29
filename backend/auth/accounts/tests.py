from django.contrib.auth.tokens import default_token_generator
from django.core import mail
from django.test import TestCase
from django.urls import reverse
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework.test import APIClient

from .models import User


class AuthFlowTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.password = 'StrongPass123!'

    def test_register_login_refresh_logout(self):
        res = self.client.post(reverse('auth-register'), {
            'full_name': 'Test Buyer', 'email': 'buyer@example.com',
            'phone': '9876543210', 'password': self.password,
        }, format='json')
        self.assertEqual(res.status_code, 201)
        self.assertEqual(User.objects.count(), 1)

        res = self.client.post(reverse('auth-login'), {
            'email': 'buyer@example.com', 'password': self.password,
        }, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertIn('access', res.data)
        self.assertIn('refresh_token', res.cookies)
        self.assertTrue(res.cookies['refresh_token']['httponly'])
        access = res.data['access']

        refresh = self.client.post(reverse('auth-token-refresh'), {}, format='json')
        self.assertEqual(refresh.status_code, 200)
        self.assertIn('access', refresh.data)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {access}')
        logout = self.client.post(reverse('auth-logout'), {}, format='json')
        self.assertEqual(logout.status_code, 204)
        old_refresh = refresh.cookies['refresh_token'].value if 'refresh_token' in refresh.cookies else None
        if old_refresh:
            self.client.cookies['refresh_token'] = old_refresh
            after = self.client.post(reverse('auth-token-refresh'), {}, format='json')
            self.assertEqual(after.status_code, 401)

    def test_password_reset_flow(self):
        user = User.objects.create_user(
            username='reset@example.com', email='reset@example.com',
            full_name='Reset User', password=self.password,
        )
        res = self.client.post(reverse('auth-password-forgot'), {'email': user.email}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 1)
        uid = urlsafe_base64_encode(force_bytes(user.pk))
        token = default_token_generator.make_token(user)

        bad = self.client.post(reverse('auth-password-reset'), {
            'uid': uid, 'token': 'bad-token', 'new_password': 'NewStrongPass456!',
        }, format='json')
        self.assertEqual(bad.status_code, 400)

        ok = self.client.post(reverse('auth-password-reset'), {
            'uid': uid, 'token': token, 'new_password': 'NewStrongPass456!',
        }, format='json')
        self.assertEqual(ok.status_code, 200)
        user.refresh_from_db()
        self.assertTrue(user.check_password('NewStrongPass456!'))

    def test_addresses_are_scoped_to_owner(self):
        u1 = User.objects.create_user(username='a@example.com', email='a@example.com',
                                      full_name='A', password=self.password)
        u2 = User.objects.create_user(username='b@example.com', email='b@example.com',
                                      full_name='B', password=self.password)
        self.client.force_authenticate(u1)
        created = self.client.post(reverse('address-list'), {
            'name': 'A', 'phone': '123', 'address': 'Street 1', 'city': 'Pune',
            'state': 'MH', 'pincode': '411001', 'country': 'India',
        }, format='json')
        self.assertEqual(created.status_code, 201)
        self.client.force_authenticate(u2)
        detail = self.client.get(reverse('address-detail', args=[created.data['id']]))
        self.assertEqual(detail.status_code, 404)
