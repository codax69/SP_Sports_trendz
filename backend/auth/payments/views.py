import json
import logging
from decimal import Decimal, InvalidOperation

from django.conf import settings
from django.db import transaction
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import Order
from orders.serializers import OrderSerializer

from .models import Payment, WebhookEvent
from .services import (
    amount_in_paise,
    capture_payment,
    create_or_reuse_razorpay_order,
    fetch_razorpay_payment,
    get_signing_secret,
    mark_payment_failed,
    verify_signature,
)

logger = logging.getLogger(__name__)


class CreateRazorpayOrderView(APIView):
    def post(self, request):
        order_number = request.data.get('order_number')
        order = Order.objects.filter(user=request.user, order_number=order_number).first()
        if order is None:
            return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)
        payment = create_or_reuse_razorpay_order(order)
        return Response({
            'gateway_order_id': payment.gateway_order_id,
            'key_id': settings.RAZORPAY_KEY_ID or 'dev_public_key',
            'amount': amount_in_paise(order.total_amount),
            'currency': 'INR',
            'order_number': order.order_number,
        })


class VerifyPaymentView(APIView):
    def post(self, request):
        order_number = request.data.get('order_number')
        gateway_order_id = request.data.get('gateway_order_id', '')
        gateway_payment_id = request.data.get('gateway_payment_id', '')
        signature = request.data.get('signature', '')

        order = Order.objects.filter(user=request.user, order_number=order_number).first()
        if order is None:
            return Response({'detail': 'Order not found.'}, status=status.HTTP_404_NOT_FOUND)

        payload = f'{gateway_order_id}|{gateway_payment_id}'
        if not verify_signature(payload, signature, get_signing_secret()):
            return Response({'detail': 'Invalid payment signature.'}, status=status.HTTP_400_BAD_REQUEST)

        payment = Payment.objects.filter(
            order=order, gateway_order_id=gateway_order_id
        ).first()
        if payment is None:
            return Response({'detail': 'Gateway order does not match this order.'}, status=status.HTTP_400_BAD_REQUEST)

        gateway_data = fetch_razorpay_payment(gateway_payment_id)
        if gateway_data is not None:
            if gateway_data.get('order_id') != gateway_order_id:
                return Response({'detail': 'Payment does not belong to this gateway order.'}, status=status.HTTP_400_BAD_REQUEST)
            if gateway_data.get('status') != 'captured' or gateway_data.get('amount') != amount_in_paise(order.total_amount):
                return Response({'detail': 'Payment has not been captured for the full amount.'}, status=status.HTTP_400_BAD_REQUEST)

        capture_payment(order, gateway_order_id, gateway_payment_id, order.total_amount)
        order.refresh_from_db()
        data = OrderSerializer(order).data
        data['payment_confirmed'] = order.payment_status == Order.PaymentStatus.PAID
        return Response(data)


@method_decorator(csrf_exempt, name='dispatch')
class RazorpayWebhookView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = []

    def post(self, request):
        raw_body = request.body.decode('utf-8', errors='replace')
        signature = request.headers.get('X-Razorpay-Signature', '')
        if not verify_signature(raw_body, signature, get_signing_secret(webhook=True)):
            logger.warning('Rejected Razorpay webhook with invalid signature')
            return Response({'detail': 'Invalid webhook signature.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            event = json.loads(raw_body)
        except (ValueError, TypeError):
            return Response({'detail': 'Invalid payload.'}, status=status.HTTP_400_BAD_REQUEST)

        event_id = event.get('id', '')
        event_type = event.get('event', '')
        if not event_id:
            return Response({'detail': 'Missing event id.'}, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            _, created = WebhookEvent.objects.get_or_create(
                event_id=event_id,
                defaults={'event_type': event_type, 'payload': event},
            )
        if not created:
            return Response({'status': 'ignored', 'reason': 'duplicate'})

        self.process_event(event_type, event.get('payload', {}))
        return Response({'status': 'processed'})

    def process_event(self, event_type, payload):
        entity = {}
        if event_type == 'payment.captured':
            entity = payload.get('payment', {}).get('entity', {})
        elif event_type == 'payment.failed':
            entity = payload.get('payment', {}).get('entity', {})
        elif event_type == 'order.paid':
            entity = payload.get('payment', {}).get('entity') or payload.get('order', {}).get('entity', {})
        elif event_type == 'refund.processed':
            self._handle_refund(payload)
            return
        else:
            return

        if not entity:
            return
        gateway_order_id = entity.get('order_id', '')
        gateway_payment_id = entity.get('id', '')
        notes = (payload.get('order', {}).get('entity', {}) or {}).get('notes', {}) or entity.get('notes', {})
        order_number = notes.get('order_number')
        order = None
        if order_number:
            order = Order.objects.filter(order_number=order_number).first()
        if order is None and gateway_order_id:
            payment = Payment.objects.filter(gateway_order_id=gateway_order_id).first()
            order = payment.order if payment else None
        if order is None:
            logger.warning('Webhook for unknown order: %s', gateway_order_id)
            return

        try:
            amount = Decimal(entity.get('amount', order.total_amount * 100)) / Decimal('100')
        except (InvalidOperation, TypeError):
            amount = order.total_amount

        if event_type == 'payment.failed':
            mark_payment_failed(order, gateway_order_id, gateway_payment_id, amount)
            return
        if event_type == 'order.paid' and entity.get('status') not in ('captured', 'paid'):
            return
        if event_type in ('payment.captured', 'order.paid') and entity.get('status') not in (None, 'captured', 'paid'):
            return
        if gateway_payment_id:
            capture_payment(order, gateway_order_id, gateway_payment_id, amount)

    def _handle_refund(self, payload):
        entity = payload.get('refund', {}).get('entity', {})
        payment_id = entity.get('payment_id')
        if not payment_id:
            return
        payment = Payment.objects.filter(gateway_payment_id=payment_id).first()
        if payment is None:
            return
        payment.status = Payment.Status.REFUNDED
        payment.save(update_fields=['status', 'updated_at'])
        order = payment.order
        order.payment_status = Order.PaymentStatus.REFUNDED
        order.save(update_fields=['payment_status', 'updated_at'])
