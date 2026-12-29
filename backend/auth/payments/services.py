import hashlib
import hmac
import logging
import uuid

import requests
from django.conf import settings
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, ValidationError

from orders.models import Order
from orders.services import cancel_order, confirm_order

from .models import Payment

logger = logging.getLogger(__name__)


def razorpay_configured():
    return bool(settings.RAZORPAY_KEY_ID and settings.RAZORPAY_KEY_SECRET)


def get_signing_secret(webhook=False):
    secret = settings.RAZORPAY_WEBHOOK_SECRET if webhook else settings.RAZORPAY_KEY_SECRET
    if not secret and settings.DEBUG:
        return settings.SECRET_KEY
    return secret


def verify_signature(payload, signature, secret):
    if not secret or not signature:
        return False
    expected = hmac.new(secret.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature)


def amount_in_paise(amount):
    return int((amount * 100).to_integral_value())


def create_or_reuse_razorpay_order(order):
    if order.payment_method != Order.PaymentMethod.RAZORPAY:
        raise ValidationError({'detail': 'Order does not use Razorpay.'})
    if order.order_status == Order.OrderStatus.CANCELLED:
        raise ValidationError({'detail': 'Cannot pay for a cancelled order.'})
    if order.payment_status in (Order.PaymentStatus.PAID, Order.PaymentStatus.REFUNDED):
        raise ValidationError({'detail': 'Order is already paid.'})
    if order.expires_at and order.expires_at <= timezone.now():
        raise ValidationError({'detail': 'Order has expired. Please create a new order.'})

    existing = Payment.objects.filter(
        order=order, gateway_order_id__gt=''
    ).order_by('-created_at').first()
    if existing:
        return existing

    amount = amount_in_paise(order.total_amount)
    if razorpay_configured():
        try:
            response = requests.post(
                f'{settings.RAZORPAY_API_BASE}/orders/',
                auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
                json={
                    'amount': amount,
                    'currency': 'INR',
                    'receipt': order.order_number,
                    'notes': {'order_number': order.order_number},
                },
                timeout=10,
            )
            response.raise_for_status()
            gateway_order_id = response.json()['id']
        except (requests.RequestException, KeyError, ValueError) as exc:
            logger.error('Razorpay order creation failed for %s: %s', order.order_number, exc)
            raise APIException('Payment gateway is temporarily unavailable. Please retry.')
    else:
        gateway_order_id = f'order_dev_{uuid.uuid4().hex[:14]}'

    payment, _ = Payment.objects.get_or_create(
        order=order,
        gateway_order_id=gateway_order_id,
        defaults={'amount': order.total_amount, 'status': Payment.Status.CREATED},
    )
    return payment


def fetch_razorpay_payment(gateway_payment_id):
    if not razorpay_configured():
        return None
    try:
        response = requests.get(
            f'{settings.RAZORPAY_API_BASE}/payments/{gateway_payment_id}',
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
            timeout=10,
        )
        response.raise_for_status()
        return response.json()
    except requests.RequestException as exc:
        logger.error('Razorpay payment fetch failed for %s: %s', gateway_payment_id, exc)
        raise APIException('Could not confirm payment with the gateway. Please retry.')


def capture_payment(order, gateway_order_id, gateway_payment_id, amount, status=None):
    with transaction.atomic():
        locked = Order.objects.select_for_update().get(pk=order.pk)
        if locked.total_amount != amount:
            raise ValidationError({'detail': 'Payment amount does not match the order total.'})

        if locked.order_status == Order.OrderStatus.CANCELLED:
            Payment.objects.update_or_create(
                gateway_payment_id=gateway_payment_id,
                defaults={
                    'order': locked,
                    'gateway_order_id': gateway_order_id,
                    'amount': amount,
                    'status': Payment.Status.REFUND_REQUIRED,
                },
            )
            locked.payment_status = Order.PaymentStatus.REFUND_REQUIRED
            locked.save(update_fields=['payment_status', 'updated_at'])
            logger.warning('Late payment %s for cancelled order %s', gateway_payment_id, locked.order_number)
            return locked

        if locked.expires_at and locked.expires_at <= timezone.now() and locked.order_status == Order.OrderStatus.PENDING_PAYMENT:
            cancel_order(locked, reason='expired before payment captured')
            Payment.objects.update_or_create(
                gateway_payment_id=gateway_payment_id,
                defaults={
                    'order': locked,
                    'gateway_order_id': gateway_order_id,
                    'amount': amount,
                    'status': Payment.Status.REFUND_REQUIRED,
                },
            )
            locked.payment_status = Order.PaymentStatus.REFUND_REQUIRED
            locked.save(update_fields=['payment_status', 'updated_at'])
            return locked

        if locked.payment_status == Order.PaymentStatus.PAID and locked.order_status == Order.OrderStatus.CONFIRMED:
            Payment.objects.update_or_create(
                gateway_payment_id=gateway_payment_id,
                defaults={
                    'order': locked,
                    'gateway_order_id': gateway_order_id,
                    'amount': amount,
                    'status': Payment.Status.CAPTURED,
                },
            )
            return locked

        payment_status = status or Payment.Status.CAPTURED
        Payment.objects.update_or_create(
            gateway_payment_id=gateway_payment_id,
            defaults={
                'order': locked,
                'gateway_order_id': gateway_order_id,
                'amount': amount,
                'status': payment_status,
            },
        )
        confirm_order(locked)
        locked.refresh_from_db()
    return locked


def mark_payment_failed(order, gateway_order_id, gateway_payment_id=None, amount=None):
    with transaction.atomic():
        locked = Order.objects.select_for_update().get(pk=order.pk)
        if locked.payment_status == Order.PaymentStatus.PAID:
            return locked
        if gateway_payment_id:
            Payment.objects.update_or_create(
                gateway_payment_id=gateway_payment_id,
                defaults={
                    'order': locked,
                    'gateway_order_id': gateway_order_id,
                    'amount': amount if amount is not None else locked.total_amount,
                    'status': Payment.Status.FAILED,
                },
            )
        if locked.order_status == Order.OrderStatus.PENDING_PAYMENT:
            locked.payment_status = Order.PaymentStatus.FAILED
            locked.save(update_fields=['payment_status', 'updated_at'])
    return locked


def check_gateway_for_captured_payment(order):
    payment = Payment.objects.filter(order=order, gateway_order_id__gt='').order_by('-created_at').first()
    if payment is None or not razorpay_configured():
        return False
    try:
        response = requests.get(
            f'{settings.RAZORPAY_API_BASE}/payments',
            auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET),
            params={'order_id': payment.gateway_order_id, 'status': 'captured'},
            timeout=10,
        )
        response.raise_for_status()
        items = response.json().get('items', [])
    except (requests.RequestException, ValueError) as exc:
        logger.error('Could not check Razorpay for order %s: %s', order.order_number, exc)
        return None
    for item in items:
        if item.get('status') == 'captured' and amount_in_paise(order.total_amount) == item.get('amount'):
            capture_payment(
                order,
                payment.gateway_order_id,
                item['id'],
                order.total_amount,
            )
            return True
    return False
