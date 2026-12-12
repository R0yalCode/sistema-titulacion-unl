# Dataset institucional de pruebas (`sgt-siaaf-v2`)

Fecha: 2026-12-12. Sustituye al lote `sgt-siaaf-v1` (70 u 80 cuentas). **Solo para bases locales de desarrollo.** Las identidades son ficticias y los documentos no tienen validez oficial.

## 1. Roles vigentes

Siete: `ESTUDIANTE`, `SECRETARIA_CARRERA`, `DIRECTOR_CARRERA`, `SECRETARIO_ABOGADO`, `ANALISTA_APOYO`, `DECANO` y `ADMINISTRADOR`. `RESPONSABLE_DEPENDENCIA` se retiró (DK-015).

## 2. Cuentas

25 en total: **21 principales** (3 por rol) y **4 estudiantes de apoyo** (D–G). Las de apoyo existen porque cada estudiante solo puede tener un expediente activo (RN-001) y Abogado, Analista y Decano necesitan expedientes en sus etapas.

Cada letra trabaja en un ámbito propio:

| Letra | Facultad / carrera (simuladas) | Escenario |
|---|---|---|
| A | Salud Humana / Enfermería | Sin actividad |
| B | FEIRNNR / Computación | Trabajo en curso |
| C | Ciencias Económicas y Administrativas / Contabilidad y Auditoría | Trabajo terminado |

## 3. Credenciales

- **Correo:** `sgtdemo.<usuario>@unl.edu.ec` (no son buzones reales).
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

| Rol (`.a` / `.b` / `.c`) | A | B | C |
|---|---|---|---|
| `secretaria` | Sin avisos | 20 solicitudes; pendiente el certificado de idioma de Estudiante B | 4 solicitudes, todas atendidas |
| `director` | Sin avisos | 6 avisos; pendiente el certificado de Estudiante B | 2 avisos, trámite terminado |
| `abogado` | Bandeja vacía | 2 expedientes: iniciar la verificación de D y completar la de E | Bandeja vacía: informe emitido |
| `analista` | Bandeja vacía | 2 expedientes: revisar los requisitos de E | Bandeja vacía: revisión terminada |
| `decano` | Bandeja vacía | 1 expediente: declarar la aptitud de F (la de G ya está declarada) | Bandeja vacía: declaratoria emitida |
| `administrador` | Los tres ven todos los expedientes | | |

## 5. Documentos

33 archivos PDF: 28 documentos de requisitos, 3 Providencias N° 590 (las genera el sistema) y 2 Memorandos N° 162.

Todos llevan logotipo de la UNL, facultad y carrera, tablas, fechas y la leyenda «DOCUMENTO DE PRUEBA — SIN VALIDEZ OFICIAL» en cada página. Las firmas de los requisitos son un trazo rotulado «Firma simulada de muestra». No hay sellos ni nombres de autoridades reales. El logotipo es el mismo recurso que usa el frontend.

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

Seis expedientes: `BORRADOR` 1, `ENVIADA` 1, `EN_VERIFICACION` 1, `INFORME_EMITIDO` 1 y `DECLARADA_APTA` 2. Se construyen solo con los servicios de negocio: historial, auditoría, plazos y notificaciones son los que produce el sistema. Las fechas son las del momento de la carga.

## 8. Tamaño

33 archivos, **1,26 MB** (antes, 6910 archivos y 806 MB). Cada documento ocupa unos 40 KB.

## 9. Regenerar

Requiere la base migrada, registrada como `desarrollo` y con los roles creados. **Haga antes un respaldo** (sección 10).

```bash
docker compose exec backend python manage.py limpiar_datos_prueba            # simulación
docker compose exec backend python manage.py limpiar_datos_prueba --ejecutar --confirmar-base sgt_siaaf
docker compose exec backend python manage.py limpiar_datos_prueba --archivos --ejecutar --confirmar-base sgt_siaaf

read -rsp "Contraseña del dataset: " SEED_DATASET_PASSWORD; echo; export SEED_DATASET_PASSWORD
docker compose exec -e SEED_DATASET_PASSWORD backend python manage.py seed_sgt_siaaf --correo-institucional
unset SEED_DATASET_PASSWORD
docker compose exec backend python manage.py seed_sgt_siaaf --listar
```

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

## 12. Pruebas realizadas (2026-12-12)

| Verificación | Resultado |
|---|---|
| Suite backend completa (SQLite, raíz del repositorio montada) | 1412 en verde, 26 omitidas |
| Ensayo de limpieza, migración y carga en una copia desechable de la base | Correcto, sin huérfanos |
| `:8000`, 25 cuentas por HTTP: contraseña, QR, activación del 2FA y segundo ingreso con código | 25/25 |
| Código 2FA incorrecto y código de recuperación repetido | Rechazados |
| Restablecer el 2FA por enlace (de un solo uso) | Correcto |
| Rol, bandeja, notificaciones y expedientes visibles por cuenta | Los esperados en las 25; las cuentas de otro ámbito no los ven |
| Iniciar una verificación con un rol distinto de Abogado | 403 |
| Descarga de los 28 documentos: PDF válido y SHA-256 igual al registrado | Correcto |
| «Mi perfil» en navegador: foto, accesorio y banner | Correcto; persisten tras recrear el backend |
| Archivos tras recrear el backend | 33, con hashes idénticos; 0 sin registro |
| Restauración de los respaldos de base y archivos | Verificada en contenedores desechables |

Después de las pruebas se borraron los registros de 2FA que habían creado.

### Sustitución en `:8000`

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

- **Abogado, Analista y Decano no pueden abrir los PDF** de los requisitos que revisan (403/404): es el hallazgo H-07 (PLB-E2-03), pendiente de autorización. Sí pueden revisar y declarar. El Administrador, el estudiante y la Secretaría (en lo que tramita) sí los descargan.
- **Secretaría y Director no tienen bandeja** por diseño: su trabajo llega por Notificaciones. El Director no puede cargar su certificado: lo carga el estudiante.
- **Administrador:** no interviene en el trámite, así que sus tres cuentas ven lo mismo.
- Todas las fechas del trámite son del día de la carga. El servidor usa UTC: un documento generado después de las 19:00 de Ecuador lleva la fecha del día siguiente.
- Trabajar con las cuentas cambia los escenarios. Para volver al punto de partida, regenere el dataset (sección 9).
