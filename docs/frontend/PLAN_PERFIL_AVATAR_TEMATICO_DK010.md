# Plan — Perfil personalizable y avatar temático (P1–P7, DK-010 / RG-001)

- **Rama:** `feat/perfil-avatar-tematico`, desde `develop` `c56e0a8` (worktree `../sgt-siaaf-perfil-avatar`).
- **Modalidad:** implementación centralizada (DK-010, enmienda 2026-11-11; RG-001). La ejecución material la hizo la herramienta de asistencia; el autor Git es el integrante responsable de cada tarea y R0yalCode es el committer.
- **Autorización del responsable (2026-12-09):** reparto P1–P7 indicado en la solicitud; se autoriza modificar frontend y backend y crear migraciones. **No** se autoriza: ejecutar migraciones contra la base de datos activa, desplegar el backend, alterar datos persistentes, operaciones O1–O8, borrar ramas o worktrees, ni fusionar en `develop`/`main`.
- **Decisiones del responsable (2026-12-09):** declarar `pillow` en `requirements.txt` (ya venía como dependencia de `reportlab`); si `GET /api/v1/auth/perfil/` responde 404 (backend sin desplegar), el frontend muestra los datos de la sesión, iniciales sin accesorio y deshabilita guardar, sin simular ni guardar nada localmente.

## 1. Reparto y commits

| Tarea | Responsable (autor Git) | Commit | Contenido |
|---|---|---|---|
| P3 Carga, recorte y validación de imágenes | 7777-C | `079fbbb` | `services/foto_perfil.py` (firma + MIME + Pillow, 1 B–5 MB, 64–6000 px, ≤ 24 Mpx, WebP 512 sin metadatos, nombre UUID); `lib/fotoPerfil.ts`; `RecorteFotografia` |
| P4 Persistencia y API | 7777-C | `d6ab990` | Campos de `User`, migración `0006`, `AlmacenFotosPerfil`, `services/perfil.py`, `views_perfil.py`, RBAC `auth:perfil`, `openapi.yaml`; cliente y queries del frontend |
| P5 Catálogo de accesorios y selector | Dan1el17 | `3abe1f0` | Diez SVG locales, `lib/accesorios.ts`, `SelectorAccesorio` |
| P2 Componente global `UserAvatar` | JJOC3S | `2d50e7e` | Foto circular, accesorio superpuesto, iniciales/icono de respaldo, cinco tamaños, modo decorativo |
| P1 Rediseño de «Mi perfil» | JJOC3S | `70e3fea` | `MiPerfilPage` (identidad, datos, personalización, seguridad), sustituye a `PerfilPage` y `PerfilFuncionarioPage` |
| P6 Integración global, responsive y accesibilidad | JuanCalopinoo | `79317bd` | `AvatarUsuarioActual` en menú de usuario, HeroPanel (estudiante, bandeja, administrador) y asistente |
| P7 Integración, pruebas, documentación y bitácora | R0yalCode | commit de este plan | Verificación PostgreSQL y migración, revisión visual, documentación |

**Equilibrio acumulado desde RG-001** (tras el ciclo L: R0yalCode, Dan1el17 y JuanCalopinoo 6; 7777-C y JJOC3S 5): JJOC3S +2 y 7777-C +2 compensan la diferencia; al cerrar P7 los cinco integrantes quedan con **7** commits.

## 2. Arquitectura

- **Persistencia** (`authentication_user`): `foto_perfil` (ruta relativa, nunca la imagen), `foto_perfil_version` (entero que cambia con cada foto para invalidar cachés) y `accesorio_perfil` (identificador del catálogo; vacío = sin accesorio).
- **Almacenamiento:** raíz privada existente, `media/private/perfiles/`, fuera de lo que sirve nginx; escritura atómica sin sobrescribir y defensa contra rutas manipuladas; el archivo anterior se borra tras el commit y hay compensación si la BD falla.
- **Endpoints** (solo el usuario autenticado; sin identificadores en la ruta, por lo que nadie puede leer ni cambiar la foto de otro):

  | Método y ruta | Uso |
  |---|---|
  | `GET /api/v1/auth/perfil/` | Datos propios + `accesorio` + `foto {version, url}` |
  | `PATCH /api/v1/auth/perfil/` | Cambiar el accesorio (los datos institucionales son de solo lectura) |
  | `GET /api/v1/auth/perfil/foto/` | Foto propia, `image/webp`, `nosniff`, CSP `sandbox`, caché privada |
  | `PUT /api/v1/auth/perfil/foto/` | Subir o sustituir la foto (multipart) |
  | `DELETE /api/v1/auth/perfil/foto/` | Quitar la foto |

  Celda RBAC `auth:perfil`, alcance `own`, para los siete roles; tasa limitada en las operaciones mutantes; errores `{"detail", "code"}`.
- **Frontend:** `usePerfil` (con `disponibilidad`), `useFotoPerfil` (URL de objeto por versión; `<img>` no envía el token), mutaciones que escriben en la caché `['perfil']` → todas las vistas cambian sin cerrar sesión. `UserAvatar` concentra la composición; `AvatarUsuarioActual` lo conecta a la caché.
- **Privacidad:** no se muestran fotografías ni accesorios de terceros. Ninguna vista actual identifica a otras personas (notificaciones y observaciones no tienen autor visible; `emisor_nombre` de resoluciones no se pinta), así que no hubo listados ajenos donde integrar el avatar.

## 3. Validaciones de seguridad de la fotografía

Backend (definitivas): firma (bytes mágicos), MIME declarado y formato detectado por Pillow deben coincidir; solo JPEG, PNG y WebP (SVG, GIF, PDF, ejecutables rechazados); vacío y > 5 MB rechazados; dimensiones 64–6000 px y ≤ 24 Mpx comprobadas antes de decodificar; truncadas o corruptas rechazadas; re-codificación desde píxeles a WebP 512 × 512 sin EXIF/XMP/ICC con orientación aplicada; nombre generado (UUID). Frontend (complementarias): tipo, tamaño, firma y coherencia, recorte cuadrado con resultado circular.

## 4. Verificación (P7, 2026-12-09)

| Verificación | Resultado |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm run build` | En verde |
| Suite frontend completa | 114 archivos, **875/875** (dos ejecuciones). `router.errores.test` («un 403…») falló una vez por tiempo con la máquina cargada y pasó 3/3 aislado: intermitencia conocida, también en `develop` |
| Backend en SQLite desechable (P3/P4) | 1057 pruebas en verde; `test_perfil_api` 39, `test_foto_perfil_servicio` 20 |
| Backend en PostgreSQL 16 desechable (`config.settings.test_postgres`, sin volumen) | Rama: 1089 OK, 8 fallos y 11 errores; `develop` `c56e0a8`: 1030 OK con **la misma lista** de 8 fallos y 11 errores (pruebas de índices escritas para SQLite y `tests/integration` que en CI se ejecutan aparte). Sin regresiones; +59 pruebas |
| Migración `0006` en PostgreSQL desechable | 0005 → usuario existente → 0006: el usuario recibe `''`, `0`, `''`; 0006 → 0005: columnas eliminadas y usuario conservado. Reversible y no destructiva |
| Navegador real (Chrome headless por CDP, arnés local ignorado por git con fixtures) | «Mi perfil» a 1366, 820 y 390 px y dashboard a 1366 y 390 px: foto 512 px cargada, accesorio guardado marcado en el selector, avatar del encabezado con accesorio, sin desbordamiento horizontal |

La base de datos activa **no** se migró y el backend de `:8000` **no** se desplegó: allí `/auth/perfil/` responde 404 y «Mi perfil» funciona en modo degradado (iniciales, guardar deshabilitado con aviso).

## 5. Limitaciones y pendientes

- Activar la personalización en `:8000` exige, con autorización expresa: respaldo, `migrate` de `0006` en la BD activa y reconstruir el backend (ver el riesgo de los PDF en la capa del contenedor).
- No existe cambio de contraseña con sesión iniciada: «Seguridad de la cuenta» conserva `/recuperar-contrasena` y `/restablecer-2fa`.
- Merge en `develop` (y después en `main`) solo con autorización expresa.
