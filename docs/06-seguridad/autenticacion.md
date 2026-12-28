---
title: "Seguridad — Autenticación"
---

# Autenticación

## Mecanismo

JWT stateless (SimpleJWT, HS256) según ADR-0003, emitido solo tras el segundo factor TOTP. Ver el [flujo de autenticación](../autenticacion/flujo-autenticacion.md).

| Parámetro | Valor |
|---|---|
| access token | 30 minutos, claims `cedula` y `roles[]` |
| refresh token | 24 horas, sin rotación |
| firma | HS256 con `JWT_SIGNING_KEY` (independiente de `SECRET_KEY`) |
| transporte | Cabecera `Authorization: Bearer` |
| almacenamiento frontend | `sessionStorage` (muere al cerrar pestaña) |

## Validaciones verificadas (pruebas)

- Credenciales inválidas → 401.
- Token expirado → 401.
- Sin token → 401 en todas las rutas de negocio.
- Firma inválida → 401.
- Anónimo → 401 (nunca 403) en rutas protegidas.

## Limitaciones conocidas

- No hay endpoint de renovación ni lista de revocación: al caducar el token de acceso se vuelve a ingresar.
- `POST /auth/logout/` revoca la confianza del dispositivo, pero no invalida un JWT ya emitido.
- La consola `/admin/` usa el inicio de sesión de Django y no aplica el segundo factor.
