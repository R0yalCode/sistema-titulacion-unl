"""Marco común de los PDF: logo, unidad académica real y leyenda de prueba."""

import pytest
from pypdf import PdfReader

from apps.academico.adapters.models import Carrera, Facultad
from apps.authentication.adapters.models import IdentidadEntornoBD, User
from apps.expedientes.adapters.models import ExpedienteTitulacion
from apps.resoluciones.adapters.pdf_generator import PDFGeneratorAdapter
from apps.resoluciones.services.emitir_informe import (
    _obtener_datos_expediente_para_pdf,
)
from core.adapters.pdf_institucional import LEYENDA_PRUEBA, leyenda_del_entorno

pytestmark = pytest.mark.django_db


@pytest.mark.parametrize(
    ("entorno", "esperada"),
    [(None, None), ("produccion", None), ("desarrollo", LEYENDA_PRUEBA)],
)
def test_leyenda_solo_en_una_base_de_desarrollo(entorno, esperada):
    if entorno:
        IdentidadEntornoBD.objects.create(entorno=entorno, base_registrada="x")
    assert leyenda_del_entorno() == esperada


def _expediente():
    facultad = Facultad.objects.create(codigo="MOCK-F", nombre="Facultad de Ejemplo")
    carrera = Carrera.objects.create(
        codigo="MOCK-C", nombre="Contabilidad", facultad=facultad
    )
    return ExpedienteTitulacion.objects.create(
        numero_expediente="EXP-2026-0001",
        estudiante=User.objects.create_user(username="e", password="x"),
        carrera_id=carrera.pk,
        facultad_id=facultad.pk,
    )


@pytest.mark.parametrize("leyenda", [None, LEYENDA_PRUEBA])
def test_providencia_con_la_carrera_del_expediente(tmp_path, leyenda):
    datos, checklist = _obtener_datos_expediente_para_pdf(_expediente())
    ruta = PDFGeneratorAdapter(output_dir=str(tmp_path)).generar_providencia_590(
        datos,
        {"nombre_completo": "Abogacía"},
        checklist,
        es_borrador=False,
        leyenda=leyenda,
    )
    paginas = PdfReader(ruta).pages
    for pagina in paginas:
        texto = pagina.extract_text()
        assert "Facultad de Ejemplo" in texto and "Carrera de Contabilidad" in texto
        assert "Computación" not in texto
        assert (LEYENDA_PRUEBA in texto) == bool(leyenda)
        assert len(pagina.images) >= 1  # logotipo


def test_expediente_sin_carrera_en_el_catalogo():
    expediente = _expediente()
    expediente.carrera_id = None
    datos, _ = _obtener_datos_expediente_para_pdf(expediente)
    assert datos["carrera_nombre"] == "No registrada"
