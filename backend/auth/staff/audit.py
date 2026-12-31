from django.contrib.admin.models import ADDITION, CHANGE, DELETION, LogEntry
from django.contrib.contenttypes.models import ContentType


def log_staff_action(request, obj, message, action_flag=CHANGE):
    if obj is None:
        return
    LogEntry.objects.log_action(
        user_id=request.user.pk,
        content_type_id=ContentType.objects.get_for_model(obj).pk,
        object_id=obj.pk,
        object_repr=str(obj)[:200],
        action_flag=action_flag,
        change_message=message[:1000],
    )


__all__ = ['ADDITION', 'CHANGE', 'DELETION', 'log_staff_action']
