---
title: "Seguridad — Configuración de claves"
---

# Configuración de claves

| Variable | Protege | Al cambiarla |
|---|---|---|
| `SECRET_KEY` | Sesiones, cookies y CSRF de Django, y enlaces de recuperación | Se cierran las sesiones de `/admin/` y los enlaces enviados dejan de valer. En desarrollo, además, hay que registrar de nuevo el 2FA |
| `JWT_SIGNING_KEY` | Firma de los JWT | Todos los tokens emitidos dejan de valer y los usuarios vuelven a ingresar |
| `MFA_ENCRYPTION_KEYS` | Secretos TOTP guardados | Admite rotación sin pérdida ([política de 2FA](../autenticacion/politica-2fa.md)) |

`SECRET_KEY` y `JWT_SIGNING_KEY` son obligatorias: sin ellas Django no arranca. Deben ser **distintas**; si coinciden, queda una advertencia en el registro. Use valores propios en cada entorno.

## Generar claves

```bash
openssl rand -base64 32        # SECRET_KEY y JWT_SIGNING_KEY, un valor distinto para cada una
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"   # MFA_ENCRYPTION_KEYS
```

## Rotar

Se recomienda una vez al año, y de inmediato si se sospecha que una clave quedó expuesta.

1. Genere el valor nuevo y sustitúyalo en el entorno.
2. Reinicie el backend. No hay periodo de convivencia entre la clave anterior y la nueva.
3. Compruebe que el ingreso funciona y que un token anterior responde 401.
4. Si rotó `JWT_SIGNING_KEY`, avise a los usuarios de que deben ingresar de nuevo.

Rote una clave cada vez: si algo falla, sabrá cuál lo causó.

## Vigencia del token

El token de acceso dura 30 minutos (`SIMPLE_JWT["ACCESS_TOKEN_LIFETIME"]`). No hay renovación automática.
