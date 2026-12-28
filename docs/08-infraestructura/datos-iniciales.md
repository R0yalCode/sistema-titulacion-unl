---
title: "Datos iniciales y de demostración"
---

# Datos iniciales y de demostración

> **Solo para bases locales de desarrollo.** Las cuentas demo no son institucionales, sus correos no son buzones reales y los datos académicos son simulados. No los cargue en producción ni use contraseñas reales.

La migración crea por sí sola el catálogo de los cinco requisitos del Art. 235. Todo lo demás es opcional y se carga con comandos de Django.

## Carga básica

Se ejecuta en este orden, con los servicios levantados y las migraciones aplicadas:

```bash
docker compose exec backend python manage.py registrar_entorno_bd desarrollo --confirmar-base sgt_siaaf

read -rsp "Contraseña para las cuentas demo: " SEED_DEMO_PASSWORD; echo
docker compose exec -e SEED_DEMO_PASSWORD="$SEED_DEMO_PASSWORD" backend python manage.py seed_initial_data
unset SEED_DEMO_PASSWORD

docker compose exec backend python manage.py seed_mock_sga --asignar-ambito-personal
```

`--confirmar-base` exige el nombre exacto de la base: use el valor de `POSTGRES_DB` si lo cambió.

| Comando | Qué crea |
|---|---|
| `registrar_entorno_bd desarrollo` | Identidad de la base. Una vez por base; no se puede cambiar después |
| `seed_initial_data` | Los 7 roles y una cuenta por rol, con correo `sgtdemo.<usuario>@unl.edu.ec` |
| `seed_mock_sga --asignar-ambito-personal` | Una facultad y dos carreras simuladas (`MOCK-…`), el perfil académico de `estudiante_1` y el ámbito del personal demo |

| Usuario | Rol |
|---|---|
| `estudiante_1` | `ESTUDIANTE` |
| `secretaria_carrera` | `SECRETARIA_CARRERA` |
| `secretario_abogado` | `SECRETARIO_ABOGADO` |
| `analista_apoyo` | `ANALISTA_APOYO` |
| `decano_feirnnr` | `DECANO` |
| `director_computacion` | `DIRECTOR_CARRERA` |
| `admin_sys` | `ADMINISTRADOR` (sin acceso a `/admin/`) |

Cada cuenta registra su autenticador en el primer ingreso ([guía de acceso](guia-acceso.md)).

### Repetición

Los comandos son idempotentes. En las cuentas existentes no cambian la contraseña ni el 2FA, pero `seed_initial_data` **vuelve a asignar** el rol demo si se había retirado, y lo asigna a cualquier cuenta que ya use uno de esos nombres de usuario.

Para cambiar una contraseña: `docker compose exec backend python manage.py changepassword <usuario>`.

## Dataset con trámites en curso

`seed_sgt_siaaf` añade 26 cuentas y 7 expedientes, uno o más por cada etapa del trámite, con sus documentos PDF. Sirve para recorrer el sistema sin preparar cada caso a mano. Procedimiento: [dataset de pruebas](../testing/DATASET_PRUEBAS_INSTITUCIONAL.md).

## Protección contra cargas en producción

Los comandos comprueban tres condiciones antes de escribir (`backend/src/core/adapters/entorno_demo.py`):

1. Los settings son `config.settings.local`, `test` o `test_postgres`.
2. No existe la marca `.entorno-produccion`, que incluye la imagen de producción.
3. La base está registrada como `desarrollo`, o es la base temporal de pytest.

La identidad se guarda en `sgt_identidad_entorno`, una tabla de una sola fila protegida con triggers contra cambios y borrado.

| Situación | Resultado |
|---|---|
| Base sin registrar o sin migrar | Carga rechazada |
| Imagen de producción sobre una base sin marca | La registra como `produccion` al arrancar |
| Imagen de producción sobre una base de `desarrollo` | El arranque se detiene |
| Respaldo restaurado | Conserva su identidad |

**Límites:** registrar como `desarrollo` una base real sin marca habilitaría la carga, y un superusuario de PostgreSQL puede desactivar los triggers.

## Crear una cuenta para la consola de administración

```bash
docker compose exec backend python manage.py createsuperuser
```

Con ella se entra en `/admin/`, donde se crean usuarios (correo `@unl.edu.ec`, rol y carrera o facultad). Defina siempre las contraseñas con `changepassword`: el formulario de la consola no las cifra. Para usar la aplicación, el superusuario también necesita un rol.
