---
title: "Seguridad — Consideraciones"
---

# Consideraciones de seguridad

## Controles implementados

| Control | Dónde |
|---|---|
| Segundo factor TOTP obligatorio para usar la API | [Política de 2FA](../autenticacion/politica-2fa.md) |
| Permisos por rol y ámbito, evaluados en el servidor | [Autorización](autorizacion.md) |
| Respuesta 404 ante objetos fuera del ámbito | `core/adapters/scope_filter.py` |
| Límites de frecuencia por IP real y por usuario | `core/adapters/throttling.py` |
| Validación de PDF por contenido (cabecera, tamaño ≤ 10 MB) | `core/adapters/pdf_validation.py` |
| Almacenamiento privado, sin URL pública | `core/adapters/local_storage.py` |
| SHA-256 comprobado en cada descarga | `peticiones/adapters/views.py` |
| Secretos TOTP cifrados; retos, códigos y tokens guardados como hash | `authentication/` |
| Claves obligatorias y sin valores por defecto | `config/settings/base.py` |
| HTTPS, HSTS, cookies seguras, CORS y CSP en producción | `config/settings/production.py` |
| Registros sin datos sensibles | `config/settings/base.py` |
| Datos de demostración bloqueados en producción | `core/adapters/entorno_demo.py` |
| Safety, Bandit y Gitleaks en cada cambio | [CI de seguridad](../09-calidad/ci-seguridad.md) |

## Limitaciones y riesgos conocidos

| Limitación | Consecuencia |
|---|---|
| `/admin/` no aplica el segundo factor | En producción debe restringirse por red |
| Un JWT emitido no se puede revocar | Sigue siendo válido hasta 30 minutos |
| Contador de límites en la memoria de cada proceso | Con varios workers, el límite efectivo se multiplica |
| Sin análisis antivirus de los PDF | Solo se valida su estructura |
| Sin respaldos automáticos | Deben programarse al desplegar |
| Mensajes sin cifrar en la base | Quien administra la base puede leerlos |
| CSP en modo de solo informe | Las violaciones no se bloquean ni se recogen |
| El entorno de desarrollo usa `DEBUG` y `runserver` | No debe exponerse a una red pública |
