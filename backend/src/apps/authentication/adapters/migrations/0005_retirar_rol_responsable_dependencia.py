"""Retira RESPONSABLE_DEPENDENCIA de los roles del MVP (DK-015; DEC-02, Opción A).

1. `AlterField`: el rol sale de los `choices` de `Role.name` (sin DDL).
2. `RunPython` con guarda: si alguna cuenta conserva el rol (`UserRole`), la
   migración se detiene sin cambios y pide ejecutar antes la baja lógica
   reversible `retirar_cuentas_responsable_dependencia`. Si no queda ninguna,
   borra la fila `Role` del rol. No borra cuentas ni otros registros.

Reversible: la vuelta atrás recrea la fila `Role` (sin asignaciones).
"""

from django.db import migrations, models

ROL_RETIRADO = "RESPONSABLE_DEPENDENCIA"


class RolConAsignacionesError(RuntimeError):
    """Quedan cuentas con el rol retirado: hay que darlas de baja antes."""


def retirar_fila_role(apps, schema_editor):
    Role = apps.get_model("authentication", "Role")
    UserRole = apps.get_model("authentication", "UserRole")
    asignaciones = UserRole.objects.filter(role__name=ROL_RETIRADO).count()
    if asignaciones:
        raise RolConAsignacionesError(
            f"{asignaciones} cuenta(s) conservan el rol {ROL_RETIRADO}. Ejecute "
            "antes `python manage.py retirar_cuentas_responsable_dependencia "
            "--manifiesto RUTA --ejecutar --confirmar` (baja lógica reversible) "
            "y vuelva a migrar. No se aplicó ningún cambio."
        )
    Role.objects.filter(name=ROL_RETIRADO).delete()


def recrear_fila_role(apps, schema_editor):
    Role = apps.get_model("authentication", "Role")
    Role.objects.get_or_create(name=ROL_RETIRADO)


class Migration(migrations.Migration):

    dependencies = [
        ("authentication", "0004_identidad_entorno_bd"),
    ]

    operations = [
        migrations.AlterField(
            model_name="role",
            name="name",
            field=models.CharField(
                choices=[
                    ("ESTUDIANTE", "Estudiante"),
                    ("SECRETARIA_CARRERA", "Secretaria de Carrera"),
                    ("SECRETARIO_ABOGADO", "Secretario/a-Abogado/a"),
                    ("ANALISTA_APOYO", "Analista de Apoyo"),
                    ("DECANO", "Decano/a"),
                    ("DIRECTOR_CARRERA", "Director de Carrera"),
                    ("ADMINISTRADOR", "Administrador"),
                ],
                max_length=64,
                unique=True,
            ),
        ),
        migrations.RunPython(retirar_fila_role, recrear_fila_role),
    ]
