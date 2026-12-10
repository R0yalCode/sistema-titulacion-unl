# Evidencias de ejecución — capturas reales (APE 07)

**Son capturas del sistema SGT-SIAAF en ejecución, no prototipos.** Se obtuvieron el 2026-12-10 con Google Chrome (headless, Chrome DevTools Protocol) sobre la compilación de producción del frontend de esta rama (idéntico a `develop` `c56e0a8`), servida en un puerto local aislado con proxy a la API real del entorno de desarrollo. No se retocaron.

## Datos usados

- Tres cuentas de prueba **ficticias** creadas para el APE 07 con el mismo mecanismo que los seeds del proyecto (`User`, `set_password`, `UserRole`): «Estudiante Prueba APE07», «Secretaría Prueba APE07» y «Administración Prueba APE07», con correos `sgtdemo.ape07.*@unl.edu.ec` (prefijo reservado a cuentas de demostración) y cédulas ficticias `11000007xx`. El perfil académico simulado del estudiante se creó con el comando del sistema `seed_mock_sga`.
- El segundo factor se registró por el flujo normal de la aplicación (clave mostrada por la propia interfaz).
- La solicitud del estudiante (EXP-2026-0009, en borrador) se creó desde la interfaz («Nueva solicitud» → «Iniciar trámite»).
- En el diálogo de carga se eligió un PDF de prueba ficticio («Documento de prueba - APE 07») o uno de 11 MB para el estado de error. **No se pulsó el envío: no se subió ningún documento.**
- Las bandejas muestran identificadores abreviados, no nombres de estudiantes.

## Capturas

| Archivo | Vista | Tamaño |
|---|---|---|
| `web/cargar_documento.png` | Diálogo «Cargar documento»: PDF elegido, vista previa (pdf.js), aviso y confirmación de revisión | Escritorio 1440 × 900 |
| `web/vista_funcional.png` | Panel del estudiante (`/estudiante`): encabezado, acción prioritaria, indicadores y seguimiento | Escritorio 1440 × 900 |
| `movil/cargar_documento_movil.png` | Mismo diálogo en una columna, a todo el ancho | Móvil 390 × 844 (×2) |
| `movil/vista_funcional_movil.png` | Panel del estudiante con menú colapsado | Móvil 390 × 844 (×2) |
| `roles/estudiante_documentos_escritorio.png` | ESTUDIANTE: peticiones con «Solicitar emisión» y «Cargar documento» en todos los requisitos | Escritorio |
| `roles/estudiante_documentos_movil.png` | ESTUDIANTE: peticiones en tarjetas | Móvil |
| `roles/secretaria_peticiones_escritorio.png` | SECRETARIA_CARRERA: mismo expediente; solo puede cargar el requisito asignado a la Secretaría | Escritorio |
| `roles/secretaria_bandeja_escritorio.png` | SECRETARIA_CARRERA: bandeja; muestra el `ErrorState` real del 500 de `/notificaciones/` (hallazgo A-7) | Escritorio |
| `roles/admin_panel_escritorio.png` | ADMINISTRADOR: panel «SIAAF Modern» con indicadores, distribución por estado y atención prioritaria | Escritorio |
| `roles/admin_panel_movil.png` | ADMINISTRADOR: panel en móvil | Móvil |
| `estados/cargar_documento_error_escritorio.png` | Estado de error: PDF de 11 MB rechazado en el cliente | Escritorio |
| `estados/cargar_documento_error_movil.png` | Estado de error en móvil | Móvil |
