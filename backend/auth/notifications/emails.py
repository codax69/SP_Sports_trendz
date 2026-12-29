from django.conf import settings
from django.core.mail import send_mail


def send_password_reset_email(user, uid, token):
    link = f'{settings.FRONTEND_URL}/reset-password?uid={uid}&token={token}'
    send_mail(
        subject='Reset your My Clothes password',
        message=f'Hello {user.full_name},\n\nUse this link to reset your password:\n{link}\n\n'
                'This link expires in 1 hour. If you did not request it, ignore this email.',
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )


def send_order_confirmation_email(order):
    lines = [
        f'Hello {order.address_name},',
        '',
        f'Your order {order.order_number} is confirmed.',
        f'Payment method: {order.get_payment_method_display()}',
        f'Total: {order.total_amount}',
        '',
        'Items:',
    ]
    for item in order.items.all():
        lines.append(f'- {item.name} ({item.size} / {item.color}) x {item.quantity} = {item.total}')
    lines += ['', f'Shipping to: {order.address_line}, {order.address_city}, '
                  f'{order.address_state} {order.address_pincode}, {order.address_country}']
    send_mail(
        subject=f'Order {order.order_number} confirmed',
        message='\n'.join(lines),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[order.user.email],
        fail_silently=False,
    )


def send_order_status_email(order):
    send_mail(
        subject=f'Order {order.order_number} - {order.get_order_status_display()}',
        message=f'Hello {order.address_name},\n\nYour order {order.order_number} is now '
                f'{order.get_order_status_display()}.'
                + (f'\nTracking: {order.tracking_url}' if order.tracking_url else ''),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[order.user.email],
        fail_silently=False,
    )
