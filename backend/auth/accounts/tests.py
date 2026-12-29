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

    def test_register_validation_errors(self):
        res = self.client.post(reverse('auth-register'), {
            'full_name': 'Buyer', 'email': 'not-an-email',
            'password': 'short',
        }, format='json')
        self.assertEqual(res.status_code, 400)
        self.assertIn('email', res.data)
        self.assertIn('password', res.data)

        User.objects.create_user(
            username='taken@example.com', email='taken@example.com',
            full_name='Taken', password=self.password,
        )
        duplicate = self.client.post(reverse('auth-register'), {
            'full_name': 'Taken', 'email': 'taken@example.com',
            'password': self.password,
        }, format='json')
        self.assertEqual(duplicate.status_code, 400)
        self.assertIn('email', duplicate.data)

    def test_login_invalid_credentials_and_refresh_without_cookie(self):
        User.objects.create_user(
            username='login@example.com', email='login@example.com',
            full_name='Login User', password=self.password,
        )
        bad = self.client.post(reverse('auth-login'), {
            'email': 'login@example.com', 'password': 'WrongPass123!',
        }, format='json')
        self.assertEqual(bad.status_code, 401)

        no_cookie = self.client.post(reverse('auth-token-refresh'), {}, format='json')
        self.assertEqual(no_cookie.status_code, 401)

    def test_profile_get_put_and_requires_auth(self):
        user = User.objects.create_user(
            username='profile@example.com', email='profile@example.com',
            full_name='Old Name', phone='1111111111', password=self.password,
        )
        self.assertEqual(self.client.get(reverse('auth-profile')).status_code, 401)
        self.assertEqual(self.client.put(reverse('auth-profile'), {'full_name': 'New'}, format='json').status_code, 401)

        self.client.force_authenticate(user)
        detail = self.client.get(reverse('auth-profile'))
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(detail.data['email'], 'profile@example.com')

        updated = self.client.put(reverse('auth-profile'), {
            'full_name': 'New Name', 'phone': '2222222222',
        }, format='json')
        self.assertEqual(updated.status_code, 200)
        user.refresh_from_db()
        self.assertEqual(user.full_name, 'New Name')
        self.assertEqual(user.phone, '2222222222')

    def test_addresses_list_create_put_delete_and_default_flag(self):
        user = User.objects.create_user(
            username='addr@example.com', email='addr@example.com',
            full_name='Addr User', password=self.password,
        )
        self.client.force_authenticate(user)
        self.assertEqual(self.client.get(reverse('address-list')).status_code, 200)

        payload = {
            'name': 'Home', 'phone': '9999999999', 'address': '1 Main St',
            'city': 'Pune', 'state': 'MH', 'pincode': '411001',
            'country': 'India', 'is_default': True,
        }
        first = self.client.post(reverse('address-list'), payload, format='json')
        self.assertEqual(first.status_code, 201)
        self.assertTrue(first.data['is_default'])

        second = self.client.post(reverse('address-list'), {
            **payload, 'name': 'Office', 'is_default': True,
        }, format='json')
        self.assertEqual(second.status_code, 201)
        self.assertTrue(second.data['is_default'])
        self.assertEqual(self.client.get(reverse('address-list')).data['results'][0]['id'], second.data['id'])
        from accounts.models import Address
        self.assertFalse(Address.objects.get(pk=first.data['id']).is_default)

        detail_url = reverse('address-detail', args=[second.data['id']])
        put = self.client.put(detail_url, {**payload, 'name': 'Office 2', 'is_default': False}, format='json')
        self.assertEqual(put.status_code, 200)
        self.assertEqual(put.data['name'], 'Office 2')

        deleted = self.client.delete(detail_url)
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(self.client.get(detail_url).status_code, 404)

    def test_forgot_password_does_not_reveal_unknown_email(self):
        res = self.client.post(reverse('auth-password-forgot'), {'email': 'nobody@example.com'}, format='json')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(len(mail.outbox), 0)

    def test_login_handles_non_string_email_and_address_validation_does_not_clear_default(self):
        bad_login = self.client.post(reverse('auth-login'), {'email': None, 'password': 123}, format='json')
        self.assertEqual(bad_login.status_code, 401)

        user = User.objects.create_user(
            username='def@example.com', email='def@example.com',
            full_name='Def User', password=self.password,
        )
        self.client.force_authenticate(user)
        first = self.client.post(reverse('address-list'), {
            'name': 'Home', 'phone': '9999999999', 'address': '1 Main St',
            'city': 'Pune', 'state': 'MH', 'pincode': '411001',
            'country': 'India', 'is_default': True,
        }, format='json')
        self.assertEqual(first.status_code, 201)

        # Missing required fields with is_default=True must fail validation without clearing existing default
        invalid = self.client.post(reverse('address-list'), {'is_default': True}, format='json')
        self.assertEqual(invalid.status_code, 400)
        from accounts.models import Address
        self.assertTrue(Address.objects.get(pk=first.data['id']).is_default)
