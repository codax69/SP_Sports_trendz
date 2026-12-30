from collections import OrderedDict
import threading
import time

from django.conf import settings


class LRUTTLCache:
    """Thread-safe bounded LRU cache with per-entry TTL expiration."""

    def __init__(self, maxsize=256, default_ttl=120):
        if maxsize < 1:
            raise ValueError('maxsize must be at least 1')
        self.maxsize = maxsize
        self.default_ttl = default_ttl
        self._data = OrderedDict()
        self._lock = threading.RLock()
        self.hits = 0
        self.misses = 0

    def get(self, key):
        now = time.monotonic()
        with self._lock:
            entry = self._data.get(key)
            if entry is None:
                self.misses += 1
                return None
            value, expires_at = entry
            if expires_at is not None and now >= expires_at:
                del self._data[key]
                self.misses += 1
                return None
            self._data.move_to_end(key)
            self.hits += 1
            return value

    def set(self, key, value, ttl=None):
        ttl_value = self.default_ttl if ttl is None else ttl
        expires_at = (time.monotonic() + ttl_value) if ttl_value and ttl_value > 0 else None
        with self._lock:
            if key in self._data:
                del self._data[key]
            elif len(self._data) >= self.maxsize:
                self._data.popitem(last=False)
            self._data[key] = (value, expires_at)

    def delete(self, key):
        with self._lock:
            self._data.pop(key, None)

    def invalidate_prefix(self, prefix):
        with self._lock:
            keys = [k for k in self._data if isinstance(k, str) and k.startswith(prefix)]
            for k in keys:
                del self._data[k]

    def clear(self):
        with self._lock:
            self._data.clear()

    def __len__(self):
        with self._lock:
            return len(self._data)


_default_ttl = getattr(settings, 'CACHE_TTL_SECONDS', 120)
category_tree_cache = LRUTTLCache(maxsize=16, default_ttl=max(_default_ttl, 300))
product_list_cache = LRUTTLCache(maxsize=256, default_ttl=min(_default_ttl, 60))
product_detail_cache = LRUTTLCache(maxsize=256, default_ttl=_default_ttl)


def invalidate_catalog_caches(slug=None):
    """Clear catalog caches after product, variant, image, or category mutations."""
    category_tree_cache.clear()
    product_list_cache.clear()
    if slug:
        product_detail_cache.delete(slug)
    else:
        product_detail_cache.clear()
