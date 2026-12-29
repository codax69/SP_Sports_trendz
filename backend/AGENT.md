# Backend development guidelines

These guidelines apply to the Django REST Framework application in `backend/auth/`.

## Implementation

- Follow the existing Django, Django REST Framework, app, serializer, view, service, and URL-routing patterns. Keep business rules in the appropriate service/model layer rather than duplicating them in views.
- Use Django ORM querysets and model relations for database access. Never build SQL by concatenating or interpolating user-controlled values; if raw SQL is unavoidable, use parameterized queries.
- Validate and normalize untrusted input at the serializer or appropriate domain boundary. Enforce authorization and ownership checks on every protected operation; authentication alone is not authorization.
- Return explicit, appropriately scoped API errors. Do not silently swallow exceptions or expose stack traces, internal details, or sensitive data in responses and logs.
- Keep changes focused. Add or update tests for changed behavior, permissions, validation, and relevant security-sensitive edge cases.

## Configuration and secrets

- **Do not edit, overwrite, or replace any real backend `.env` file.** Use `backend/auth/.env.example` as the reference for supported environment variable names and expected configuration.
- Never commit real credentials, Django `SECRET_KEY` values, database passwords, payment keys, webhook secrets, or email credentials. Keep secrets in environment configuration, not source code, tests, logs, or API responses.
- Do not weaken production security settings or add insecure fallback secrets. Make configuration changes explicit and update `.env.example` only when a new or changed variable needs documenting; keep all example values non-secret.

## Security review before finishing

- Check for SQL injection: use ORM filters or parameterized SQL, including for search, sorting, pagination, and raw queries.
- Check for XSS: keep API output as data, avoid generating trusted HTML from user input, and validate/sanitize content wherever it is rendered by a client.
- Check authentication, object-level authorization, input validation, CSRF/CORS behavior, rate limits, and sensitive-data exposure for affected endpoints.
- For payment flows, verify amounts and order state on the server; verify webhook signatures using the configured secret and handle repeated deliveries safely.
- Ensure secrets are never returned, logged, or exposed through error messages. Do not weaken TLS, cookie, host, or other security settings to make a test pass.

## Verification

From `backend/auth/`, run the checks relevant to the change:

```sh
python manage.py check
python manage.py test
```
