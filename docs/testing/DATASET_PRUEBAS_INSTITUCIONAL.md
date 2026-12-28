# Dataset institucional de pruebas (`sgt-siaaf-v2`)

Carga 26 cuentas ficticias y 7 expedientes en distintas etapas del trámite, con sus documentos PDF. **Solo para bases locales de desarrollo.** Los documentos no tienen validez oficial.

## 1. Cargar

Requiere la [carga básica](../08-infraestructura/datos-iniciales.md) (base migrada, registrada como `desarrollo` y con los roles creados):

```bash
read -rsp "Contraseña del dataset: " SEED_DATASET_PASSWORD; echo
docker compose exec -e SEED_DATASET_PASSWORD="$SEED_DATASET_PASSWORD" backend \
  python manage.py seed_sgt_siaaf --correo-institucional
unset SEED_DATASET_PASSWORD
docker compose exec backend python manage.py seed_sgt_siaaf --listar
```

`--correo-institucional` crea las cuentas como `sgtdemo.<usuario>@unl.edu.ec`, el dominio que admite la pantalla de ingreso. El comando es idempotente y no modifica las cuentas existentes.

## 2. Cuentas

26 en total: **21 principales** (3 por rol) y **5 estudiantes de apoyo** (D–H). Las de apoyo existen porque cada estudiante solo puede tener un expediente activo (RN-001) y Abogado, Analista y Decano necesitan expedientes en sus etapas. H aporta la única etapa que faltaba: un documento observado.

Cada letra trabaja en un ámbito propio:

| Letra | Facultad / carrera (simuladas) | Escenario |
|---|---|---|
| A | Salud Humana / Enfermería | Sin actividad |
| B | FEIRNNR / Computación | Trabajo en curso |
| C | Ciencias Económicas y Administrativas / Contabilidad y Auditoría | Trabajo terminado |

## 3. Credenciales

- **Contraseña inicial:** una sola para todas, la que se indique en `SEED_DATASET_PASSWORD`. No está en el repositorio.
- **Ningún correo es un buzón verificado.** El comando se niega a ejecutarse si el sistema puede enviar correo real.
- **Estado:** activas, sin `is_staff`, sin `is_superuser` y sin 2FA registrado. Cada cuenta lo registra en su [primer ingreso](../08-infraestructura/guia-acceso.md).
- **Identidades propias (opcional):** `--identidades <archivo>` lee nombres y usuarios de un JSON local, que no se versiona:

  ```json
  {"ESTUDIANTE": {"A": {"nombres": "…", "apellidos": "…", "usuario": "nombre.apellido"}}}
  ```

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

38 archivos, unos **1,4 MB**. Cada documento ocupa unos 40 KB.

## 9. Retirar o regenerar

`limpiar_datos_prueba` retira las cuentas del dataset o con correo `sgtdemo.*`, **incluidas las de la carga básica**, y todo lo que depende de ellas. Sin `--ejecutar` solo simula. Haga antes un [respaldo](../08-infraestructura/mantenimiento.md#respaldo-y-restauración).

```bash
docker compose exec backend python manage.py limpiar_datos_prueba                 # simulación
docker compose exec backend python manage.py limpiar_datos_prueba --ejecutar --confirmar-base sgt_siaaf
docker compose exec backend python manage.py limpiar_datos_prueba --archivos --ejecutar --confirmar-base sgt_siaaf
```

Conserva los superusuarios, los roles y los catálogos. Se detiene sin borrar nada si encuentra una cuenta que no pueda atribuir a las pruebas. Después, repita la carga.

## 10. Limitaciones

- **Dirección de Carrera** no tiene bandeja por diseño: consulta cada expediente desde sus avisos. No puede cargar su certificado: lo carga el estudiante.
- **Administrador:** no interviene en el trámite, así que sus tres cuentas ven lo mismo.
- Todas las fechas del trámite son del día de la carga. El servidor usa UTC: un documento generado después de las 19:00 de Ecuador lleva la fecha del día siguiente.
- Trabajar con las cuentas cambia los escenarios. Para volver al punto de partida, regenere el dataset (sección 9).
