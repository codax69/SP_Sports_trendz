import logging

from django.core.management.base import BaseCommand
from django.utils import timezone

from orders.models import Order
from orders.services import cancel_order
from payments.services import check_gateway_for_captured_payment

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = 'Cancel expired unpaid orders and restore stock once.'

    def handle(self, *args, **options):
        expired = Order.objects.filter(
            order_status=Order.OrderStatus.PENDING_PAYMENT,
            expires_at__lte=timezone.now(),
        ).select_related('user')
        cancelled = 0
        skipped = 0
        for order in expired:
            gateway_result = check_gateway_for_captured_payment(order)
            if gateway_result:
                self.stdout.write(f'Confirmed late payment for {order.order_number}')
                continue
            if gateway_result is None:
                skipped += 1
                self.stderr.write(f'Skipped {order.order_number}: gateway check failed')
                continue
            if cancel_order(order, reason='expired unpaid order'):
                cancelled += 1
                self.stdout.write(f'Cancelled expired order {order.order_number}')
        self.stdout.write(self.style.SUCCESS(f'Expired orders cancelled: {cancelled}, skipped: {skipped}'))
