"""Retira RESPONSABLE_DEPENDENCIA de los choices de rol_emisor_sugerido y
dependencia_emisora (DK-015). Sin DDL: los datos ya se convirtieron en
0004_opcion_a_dependencia_emisora.
"""

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("peticiones", "0004_opcion_a_dependencia_emisora"),
    ]

    operations = [
        migrations.AlterField(
            model_name="catalogodocumental",
            name="rol_emisor_sugerido",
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
            ),
        ),
        migrations.AlterField(
            model_name="peticiondocumental",
            name="dependencia_emisora",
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
            ),
        ),
    ]
