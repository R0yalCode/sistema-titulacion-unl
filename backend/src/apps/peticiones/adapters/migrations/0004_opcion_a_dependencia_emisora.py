"""Aplica DEC-02, Opción A, a los requisitos de prácticas, idioma B1 y Tesorería.

La siembra histórica `0002_catalogo_base_art235` les asignó como emisor el
rol `RESPONSABLE_DEPENDENCIA` (Opción B, fuera del MVP). Con la Opción A, la
Secretaría de Carrera es la responsable de tramitar esas peticiones en el
sistema (recibe la solicitud y puede cargar el PDF); no por ello emite
institucionalmente los certificados.

Solo se actualizan `CatalogoDocumental.rol_emisor_sugerido` y
`PeticionDocumental.dependencia_emisora` cuando valen
`RESPONSABLE_DEPENDENCIA`. Estados, fechas y documentos no cambian, y
`QuerySet.update()` no toca `fecha_actualizacion` (`auto_now`).

Reversible: la vuelta atrás restablece el valor anterior en los tres
requisitos base y en sus peticiones.
"""

from django.db import migrations

VALOR_ANTERIOR = "RESPONSABLE_DEPENDENCIA"
VALOR_OPCION_A = "SECRETARIA_CARRERA"
CODIGOS_AFECTADOS = (
    "ART235-02-PRACTICAS-VINCULACION",
    "ART235-03-IDIOMA-B1",
    "ART235-05-TESORERIA",
)


def adelante(apps, schema_editor):
    catalogo = apps.get_model("peticiones", "CatalogoDocumental")
    peticiones = apps.get_model("peticiones", "PeticionDocumental")
    catalogo.objects.filter(rol_emisor_sugerido=VALOR_ANTERIOR).update(
        rol_emisor_sugerido=VALOR_OPCION_A
    )
    peticiones.objects.filter(dependencia_emisora=VALOR_ANTERIOR).update(
        dependencia_emisora=VALOR_OPCION_A
    )


def atras(apps, schema_editor):
    catalogo = apps.get_model("peticiones", "CatalogoDocumental")
    peticiones = apps.get_model("peticiones", "PeticionDocumental")
    catalogo.objects.filter(
        codigo_requisito__in=CODIGOS_AFECTADOS,
        rol_emisor_sugerido=VALOR_OPCION_A,
    ).update(rol_emisor_sugerido=VALOR_ANTERIOR)
    peticiones.objects.filter(
        requisito__codigo_requisito__in=CODIGOS_AFECTADOS,
        dependencia_emisora=VALOR_OPCION_A,
    ).update(dependencia_emisora=VALOR_ANTERIOR)


class Migration(migrations.Migration):

    dependencies = [
        ("peticiones", "0003_documentoentregado_and_more"),
    ]

    operations = [
        migrations.RunPython(adelante, atras),
    ]
