# Mascotas

Ilustraciones complementarias de la interfaz. **No son marca oficial de la Universidad Nacional de Loja** ni sustituyen a su logotipo.

- **Procedencia:** ilustraciones generadas a partir de referencias aportadas por el equipo.
- **Autorización de uso:** decisión DEC-15 de la [especificación del frontend](../../docs/especificacion/003-frontend-titulacion/clarify.md).
- **Ubicación:** `frontend/public/assets/mascotas/`. Son los archivos originales, sin recompresión.

| Archivo | Uso |
|---|---|
| `mascota-401.png` | Sesión expirada |
| `mascota-403.png` | Acceso denegado |
| `mascota-404.png` | Página o datos no encontrados y, de forma provisional, el asistente |
| `mascota-500.png` | Error del servidor y sin conexión |
| `mascota-503.png` | Servicio no disponible y tiempo agotado |

Siempre son decorativas (`alt=""`): la información la aporta el texto.

Para cambiar la del asistente, edite `ASISTENTE.mascota` en `src/features/asistente/configuracion.ts` y anote aquí la procedencia de la nueva ilustración.
