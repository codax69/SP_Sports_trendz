import logging

from django.apps import AppConfig
from django.db import connections


logger = logging.getLogger('database')


class CatalogConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'catalog'

    def ready(self):
        from . import signals  # noqa: F401

        database = connections['default'].settings_dict
        engine = database.get('ENGINE', '').rsplit('.', maxsplit=1)[-1]
        details = [f'engine={engine}', f'name={database.get("NAME")}']

        if database.get('HOST'):
            details.append(f'host={database["HOST"]}')
        if database.get('PORT'):
            details.append(f'port={database["PORT"]}')

        logger.info('Database in use: %s', ', '.join(details))
