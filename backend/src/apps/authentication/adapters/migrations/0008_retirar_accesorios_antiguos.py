"""Retira los nueve accesorios temáticos antiguos del avatar (C1).

1. `RunPython`: las cuentas que tengan guardado uno de los nueve pasan a "sin
   accesorio" (cadena vacía). Solo se toca `accesorio_perfil`.
2. `AlterField`: salen de los `choices` (sin DDL).

La vuelta atrás restaura los `choices`, pero no la elección de cada cuenta:
al unificar los nueve valores en uno, el original no se conserva.
"""

from django.db import migrations, models

ACCESORIOS_RETIRADOS = (
    "navidad",
    "halloween",
    "cupido",
    "cumpleanos",
    "anio_nuevo",
    "corona",
    "academico",
    "san_patricio",
    "divertido",
)


def convertir_a_sin_accesorio(apps, schema_editor):
    User = apps.get_model("authentication", "User")
    User.objects.using(schema_editor.connection.alias).filter(
        accesorio_perfil__in=ACCESORIOS_RETIRADOS
    ).update(accesorio_perfil="")


class Migration(migrations.Migration):

    dependencies = [
        ("authentication", "0007_perfil_banner"),
    ]

    operations = [
        migrations.RunPython(convertir_a_sin_accesorio, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="user",
            name="accesorio_perfil",
            field=models.CharField(
                blank=True,
                choices=[("graduacion", "Graduación")],
                default="",
                max_length=32,
            ),
        ),
    ]
