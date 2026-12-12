---
title: "Módulo: mensajería"
---

# M-08 — mensajería interna

| Campo | Valor |
|---|---|
| Objetivo | Mensajes entre usuarios dentro del sistema. Nunca salen por correo (DEC-01) |
| Roles | Los siete. Cada usuario alcanza solo sus mensajes |
| Código | `backend/src/apps/mensajeria/` |
| Tabla | `mensajeria_mensajeinterno` (migración `mensajeria.0001`) |

Es un módulo propio porque un mensaje no es un aviso: tiene remitente, respuestas e historial, y no pertenece a un expediente. `NotificacionInterna` solo avisa de su llegada.

## Reglas (decisión del responsable, 2026-12-12)

1. Cualquier usuario activo escribe a cualquier otro, sin límite de rol, carrera ni facultad.
2. El buscador muestra nombre y rol. Excluye las cuentas inactivas y las que no tienen rol, porque no pueden entrar a leer. No expone correo ni cédula.
3. Solo el remitente y el destinatario leen un mensaje. Para cualquier otro, incluido el Administrador, responde 404.
4. El destinatario siempre puede responder, salvo que la otra cuenta ya no esté activa. El historial se conserva.
5. Solo el destinatario cambia entre leído y pendiente. Su notificación cambia a la vez.
6. La notificación lleva el remitente y el asunto, nunca el texto, y solo la ve el destinatario.
7. El modelo no está en la consola de administración, sus avisos se ocultan allí y el contenido no se copia a la auditoría.

## API

| Método | Ruta | Uso |
|---|---|---|
| GET | `/api/v1/mensajes/?carpeta=recibidos\|enviados&leido=false` | Bandejas paginadas, sin el cuerpo |
| POST | `/api/v1/mensajes/` | `{destinatario, asunto, cuerpo}`. 400 `destinatario_no_disponible` |
| GET | `/api/v1/mensajes/destinatarios/?q=` | Buscar por nombre y apellido, sin distinguir tildes |
| GET | `/api/v1/mensajes/{id}/` | Mensaje completo |
| PATCH | `/api/v1/mensajes/{id}/` | `{leido}`; solo el destinatario |
| GET | `/api/v1/mensajes/{id}/conversacion/` | Historial, del más antiguo al último |
| POST | `/api/v1/mensajes/{id}/responder/` | `{cuerpo}` |

Límites: asunto de 150 caracteres, texto de 5000 y 30 operaciones de escritura por minuto y usuario.

**Limitación:** quien administra la base de datos puede leer la tabla; el contenido no está cifrado.
