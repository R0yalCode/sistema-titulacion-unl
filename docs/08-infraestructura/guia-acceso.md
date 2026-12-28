---
title: "Guía de acceso"
---

# Guía de acceso

## Ingresar

1. Abra `/login` (en desarrollo, `http://localhost:8000/login`).
2. En **«Nombre de usuario»** escriba el **correo institucional completo** (`usuario@unl.edu.ec`). No se admiten otros dominios.
3. Escriba la contraseña.
4. Complete el segundo factor.

El sistema abre la pantalla que corresponde al rol: `/estudiante` para estudiantes, `/bandeja` para el personal y `/no-habilitado` para una cuenta sin rol. La sesión dura **30 minutos**; al caducar hay que ingresar de nuevo.

## Segundo factor (2FA)

El sistema usa códigos temporales TOTP. Funciona con Google Authenticator o cualquier aplicación compatible, y no se comunica con Google.

### Primer ingreso

1. Tras la contraseña aparece **«Configurar verificación en dos pasos»** con un código QR.
2. En la aplicación, elija agregar una cuenta y escanee el QR. Si no puede, abra **«¿No puede escanear el código?»** y escriba la clave manual, de tipo «basada en el tiempo».
3. Escriba el código de 6 dígitos y pulse **«Verificar y activar»**.
4. **Guarde los 10 códigos de recuperación**: no vuelven a mostrarse.

El QR y la clave manual son confidenciales. Caducan a los 5 minutos; si ocurre, inicie sesión de nuevo.

### Ingresos siguientes

Escriba el código vigente. Cambia cada 30 segundos y se acepta una sola vez.

**«Confiar en este dispositivo»** evita pedir el código en ese navegador durante 5 días. Cerrar sesión, cambiar la contraseña o restablecer el 2FA revocan esa confianza. No lo use en equipos compartidos.

### Límites

| Situación | Efecto |
|---|---|
| 5 ingresos por minuto desde la misma red | Hay que esperar un minuto |
| 5 códigos erróneos en un intento | Se vuelve a pedir la contraseña |
| 10 fallos en 15 minutos | El segundo factor de la cuenta se bloquea temporalmente |

## Recuperar el acceso

**Olvidó la contraseña.** Pulse **«Restablecer contraseña»** y escriba su correo. Si la cuenta existe, recibe un enlace de un solo uso, válido 1 hora.

**Perdió el teléfono, pero tiene un código de recuperación.** En la pantalla del código elija **«¿Perdió su teléfono? Use un código de recuperación»**. Se anulan el autenticador anterior y los demás códigos, y se registra uno nuevo.

**Perdió el teléfono y los códigos.** Pulse **«Restablecer doble factor de autenticación (2FA)»** y escriba correo, cédula y contraseña actual. Recibe un enlace de un solo uso, válido 1 hora. Si restableció la contraseña en las últimas 72 horas, el enlace no se envía hasta que pase ese plazo.

**Tampoco tiene acceso al correo.** Un administrador puede restablecer el 2FA desde `/admin/` tras verificar la identidad.

En todos los casos el mensaje en pantalla es el mismo, para no revelar si la cuenta existe.

> **En desarrollo no se envían correos.** El mensaje y su enlace aparecen en el registro del backend: `docker compose logs backend`.

Detalle técnico: [flujo de autenticación](../autenticacion/flujo-autenticacion.md) y [política de 2FA](../autenticacion/politica-2fa.md).
