# Dataset institucional de pruebas (`sgt-siaaf-v2`)

Fecha: 2026-12-12 (segunda revisión: identidades propias, expediente observado y mensajes). Sustituye al lote `sgt-siaaf-v1` (70 u 80 cuentas). **Solo para bases locales de desarrollo.** Las identidades son ficticias y los documentos no tienen validez oficial.

## 1. Roles vigentes

Siete: `ESTUDIANTE`, `SECRETARIA_CARRERA`, `DIRECTOR_CARRERA`, `SECRETARIO_ABOGADO`, `ANALISTA_APOYO`, `DECANO` y `ADMINISTRADOR`. `RESPONSABLE_DEPENDENCIA` se retiró (DK-015).

## 2. Cuentas

26 en total: **21 principales** (3 por rol) y **5 estudiantes de apoyo** (D–H). Las de apoyo existen porque cada estudiante solo puede tener un expediente activo (RN-001) y Abogado, Analista y Decano necesitan expedientes en sus etapas. H aporta la única etapa que faltaba: un documento observado.

Cada letra trabaja en un ámbito propio:

| Letra | Facultad / carrera (simuladas) | Escenario |
|---|---|---|
| A | Salud Humana / Enfermería | Sin actividad |
| B | FEIRNNR / Computación | Trabajo en curso |
| C | Ciencias Económicas y Administrativas / Contabilidad y Auditoría | Trabajo terminado |

## 3. Credenciales

- **Identidades:** nombres, apellidos y usuario `nombre.apellido` ficticios, leídos de un archivo JSON local con `--identidades`. **No se versionan:** el repositorio es público y los correos usan el dominio institucional. En este documento las cuentas se nombran por rol y letra.
- **Sin ese archivo:** `--correo-institucional` crea `sgtdemo.<usuario>@unl.edu.ec` con nombres neutros.
- **Ninguno es un buzón verificado.** El comando se niega a ejecutarse si el sistema puede enviar correo real.
- **Contraseña inicial:** una sola para todas. No está en el repositorio: la define quien carga el dataset en `SEED_DATASET_PASSWORD`. Guárdela fuera del repositorio con permisos 600.
- **Estado:** activas, sin `is_staff`, sin `is_superuser` y **sin 2FA registrado**.

## 4. Escenarios

| Usuario | Tipo | Estado del trámite | Qué puede hacer |
|---|---|---|---|
| `estudiante.a` | Principal | Sin expediente | Crear su solicitud |
| `estudiante.b` | Principal | `BORRADOR`, 3 de 5 documentos | Cargar los 2 que faltan y enviar |
| `estudiante.c` | Principal | `DECLARADA_APTA`, 5 de 5 verificados | Consultar y descargar |
| `estudiante.d` | Apoyo | `ENVIADA` | Esperar el inicio de la verificación |
| `estudiante.e` | Apoyo | `EN_VERIFICACION`, 3 de 5 verificados | Esperar la revisión |
| `estudiante.f` | Apoyo | `INFORME_EMITIDO` | Esperar la declaratoria |
| `estudiante.g` | Apoyo | `DECLARADA_APTA` | Consultar y descargar |
| `estudiante.h` | Apoyo | `OBSERVADA`, idioma por corregir | Corregir el documento en línea |

| Rol (`.a` / `.b` / `.c`) | A | B | C |
|---|---|---|---|
| `secretaria` | Bandeja vacía | 6 expedientes: cargar el idioma de B y corregir el de H; un mensaje por leer | 1 expediente terminado |
| `director` | Sin avisos | Avisos informativos de su carrera | Avisos de un trámite terminado |
| `abogado` | Bandeja vacía | 3 expedientes: iniciar la verificación de D, completar la de E y seguir la corrección de H | Bandeja vacía: informe emitido |
| `analista` | Bandeja vacía | 3 expedientes: revisar los requisitos de E; un mensaje por leer | Bandeja vacía: revisión terminada |
| `decano` | Bandeja vacía | 1 expediente: declarar la aptitud de F | Bandeja vacía: declaratoria emitida |
| `administrador` | Los tres ven todos los expedientes | | |

## 5. Documentos

38 archivos PDF: 33 documentos de requisitos, 3 Providencias N° 590 (las genera el sistema) y 2 Memorandos N° 162.

Todos llevan logotipo de la UNL, facultad y carrera, tablas, fechas y la leyenda «DOCUMENTO DE PRUEBA — SIN VALIDEZ OFICIAL» en cada página. Las firmas de los requisitos son un trazo rotulado «Firma simulada de muestra». Donde firma la Secretaría figura el nombre de la cuenta ficticia de esa carrera. No hay sellos ni nombres de autoridades reales. El archivo se llama como el documento y su titular (`certificado-idioma-b1-<nombre>.pdf`). El logotipo es el mismo recurso que usa el frontend.

La leyenda también aparece en cualquier Providencia emitida en una base registrada como `desarrollo`; en producción no.

## 6. Requisitos representados

| Requisito (Art. 235) | Documento | Lo carga |
|---|---|---|
| `ART235-01-RECORD-ACADEMICO` | Récord académico con 24 asignaturas | Secretaría de Carrera |
| `ART235-02-PRACTICAS-VINCULACION` | Prácticas y vinculación, con horas y evaluación | Secretaría de Carrera |
| `ART235-03-IDIOMA-B1` | Suficiencia B1 por destreza | Secretaría de Carrera |
| `ART235-04-DIRECTOR-TRABAJO` | Certificado del Director del trabajo | Estudiante |
| `ART235-05-TESORERIA` | No adeudar, con estado de cuenta | Secretaría de Carrera |

## 7. Estados

Siete expedientes: `BORRADOR` 1, `ENVIADA` 1, `EN_VERIFICACION` 1, `OBSERVADA` 1, `INFORME_EMITIDO` 1 y `DECLARADA_APTA` 2. Se construyen solo con los servicios de negocio: historial, auditoría, plazos y notificaciones son los que produce el sistema. Las fechas son las del momento de la carga.

## 8. Tamaño

38 archivos, unos **1,4 MB** (el lote `v1` ocupaba 806 MB en 6910 archivos). Cada documento ocupa unos 40 KB.

## 9. Regenerar

Requiere la base migrada, registrada como `desarrollo` y con los roles creados. **Haga antes un respaldo** (sección 10).

```bash
docker compose exec backend python manage.py migrate                          # antes de limpiar
docker compose exec backend python manage.py limpiar_datos_prueba            # simulación
docker compose exec backend python manage.py limpiar_datos_prueba --ejecutar --confirmar-base sgt_siaaf
docker compose exec backend python manage.py limpiar_datos_prueba --archivos --ejecutar --confirmar-base sgt_siaaf

read -rsp "Contraseña del dataset: " SEED_DATASET_PASSWORD; echo; export SEED_DATASET_PASSWORD
docker compose exec -T -e SEED_DATASET_PASSWORD backend python manage.py seed_sgt_siaaf \
  --identidades /dev/stdin < ~/.config/sgt-siaaf/identidades-dataset.json
unset SEED_DATASET_PASSWORD
docker compose exec backend python manage.py seed_sgt_siaaf --listar
```

El archivo de identidades asigna una a cada cuenta:

```json
{"ESTUDIANTE": {"A": {"nombres": "…", "apellidos": "…", "usuario": "nombre.apellido"}}}
```

El comando lo rechaza, sin crear nada, si falta una cuenta, si un usuario se repite o si ya existe.

`limpiar_datos_prueba` solo retira cuentas marcadas por el dataset o con correo `sgtdemo.*`, junto con todo lo que depende de ellas. Conserva los superusuarios, los roles y los catálogos. Se detiene sin borrar nada si encuentra una cuenta o una dependencia que no pueda atribuir a las pruebas. También borra el 2FA registrado en esas cuentas.

## 10. Respaldar y restaurar

```bash
# Respaldar
docker compose exec -T db sh -c 'pg_dump -Fc -U $POSTGRES_USER $POSTGRES_DB' > sgt_siaaf.dump
docker compose exec -T backend tar -C /app/backend/src/media -czf - . > media.tar.gz

# Restaurar (sustituye la base y los archivos actuales)
docker compose stop backend
docker compose exec -T db sh -c 'dropdb -U $POSTGRES_USER --force $POSTGRES_DB && createdb -U $POSTGRES_USER $POSTGRES_DB'
docker compose exec -T db sh -c 'pg_restore -U $POSTGRES_USER -d $POSTGRES_DB' < sgt_siaaf.dump
docker compose start backend
docker compose exec -T backend sh -c 'find src/media -mindepth 1 -delete && tar -C src/media -xzf -' < media.tar.gz
```

Un respaldo anterior a las migraciones `authentication.0004`–`0008` necesita también la imagen del backend de esa fecha, o aplicar las migraciones después.

## 11. Registrar el 2FA

1. Entre en `http://localhost:8000/login` con el correo y la contraseña.
2. Escanee el QR con Google Authenticator (u otra aplicación TOTP) o escriba la clave manual.
3. Introduzca el código de 6 dígitos para activarlo.
4. Guarde los códigos de recuperación: se muestran una sola vez y cada uno sirve una vez.

Repita el proceso en cada cuenta; cada una tiene su propio secreto. El sistema admite 5 ingresos por minuto: si aparece el aviso de demasiados intentos, espere un minuto. Si pierde el autenticador, use un código de recuperación (retira el autenticador y obliga a registrar uno nuevo) o «Recuperar acceso a la aplicación de autenticación». En desarrollo el enlace no se envía por correo: aparece en `docker compose logs backend`.

## 12. Pruebas realizadas

Las de esta revisión (cuentas, 2FA, documentos por rol, Secretaría, mensajería y notificaciones en `:8000`) están en [DEMO_INSTITUCIONAL_INTEGRAL.md](DEMO_INSTITUCIONAL_INTEGRAL.md).

### Primera sustitución en `:8000` (2026-12-12)

- Todas las cuentas menos el superusuario `admin` (91) tenían marca de prueba: lote `sgt-siaaf-v1` o correo `sgtdemo.*`. Se retiraron con sus 9 expedientes, 45 peticiones, 34 documentos y demás dependencias. `admin`, roles y catálogos se conservaron.
- De los 6910 archivos, 37 pertenecían a esos registros y 6873 no estaban vinculados a ninguno: eran restos de pruebas automáticas.
- Migraciones aplicadas: `authentication.0004`–`0008` y `peticiones.0004`–`0005`. Estas últimas solo cambiaron el responsable de trámite de 3 requisitos del catálogo a `SECRETARIA_CARRERA` (DEC-02, Opción A, aprobada el 2026-12-07).

## 13. Commits

Modalidad: implementación centralizada (DK-010; RG-001). Autor Git: responsable de la tarea; committer: R0yalCode.

| Tarea | Responsable | Commit |
|---|---|---|
| DS-1 Marco institucional y Providencia con la carrera real | 7777-C | `78597a1` |
| DS-2 Documentos de los requisitos | JuanCalopinoo | `9f9462b` |
| DS-3 Dataset y escenarios | JJOC3S | `588a815` |
| DS-4 Limpieza segura | Dan1el17 | `ec4fbf8` |
| DS-5 Despliegue, verificación y documentación | R0yalCode | commit de este documento |

## 14. Limitaciones

- **Dirección de Carrera** no tiene bandeja por diseño: consulta cada expediente desde sus avisos. No puede cargar su certificado: lo carga el estudiante.
- **Administrador:** no interviene en el trámite, así que sus tres cuentas ven lo mismo.
- Todas las fechas del trámite son del día de la carga. El servidor usa UTC: un documento generado después de las 19:00 de Ecuador lleva la fecha del día siguiente.
- Trabajar con las cuentas cambia los escenarios. Para volver al punto de partida, regenere el dataset (sección 9).
