"""Documentos de muestra: contenido completo, coherente y con la leyenda."""

from datetime import date

import pytest
from pypdf import PdfReader

from apps.entorno_pruebas import dataset, documentos
from apps.peticiones.adapters.models import CatalogoDocumental
from core.adapters.pdf_institucional import LEYENDA_PRUEBA

CODIGOS = sorted(documentos.GENERADORES)
CARRERAS = [c for c in dataset.CARRERAS if c.codigo in documentos.MALLAS]


def _titular(carrera, numero=7):
    facultad = next(f for f in dataset.FACULTADES if f.codigo == carrera.facultad)
    return documentos.Titular(
        nombre="Estudiante G de Prueba",
        cedula="9900000007",
        carrera=carrera.codigo,
        carrera_nombre=carrera.nombre,
        facultad_nombre=facultad.nombre,
        numero=numero,
        fecha=date(2026, 12, 4),
        secretaria="Secretaría B de Prueba",
    )


def _texto(archivo):
    lector = PdfReader(archivo)
    return [" ".join(p.extract_text().split()) for p in lector.pages]


@pytest.mark.django_db
def test_hay_un_documento_por_cada_requisito_base():
    base = CatalogoDocumental.objects.filter(es_obligatorio_base=True, activo=True)
    assert sorted(base.values_list("codigo_requisito", flat=True)) == CODIGOS


@pytest.mark.parametrize("carrera", CARRERAS, ids=lambda c: c.codigo)
@pytest.mark.parametrize("codigo", CODIGOS)
def test_documento_completo_con_leyenda_en_cada_pagina(codigo, carrera):
    titular = _titular(carrera)
    archivo = documentos.generar(codigo, titular)

    assert archivo.name.endswith("-estudiante-g-de-prueba.pdf")
    assert len(archivo.getvalue()) < 60_000
    paginas = _texto(archivo)
    assert all(LEYENDA_PRUEBA in pagina for pagina in paginas)
    texto = " ".join(paginas)
    for dato in (titular.nombre, titular.cedula, carrera.nombre, "Firma simulada"):
        assert dato in texto
    if "Secretaría de Carrera" in texto and codigo.startswith(
        ("ART235-01", "ART235-02")
    ):
        assert f"{titular.secretaria} · Secretaría de Carrera" in texto
    assert len(texto) > 900  # no es un marcador de posición


def test_mismo_titular_mismo_contenido_y_otro_titular_distinto():
    carrera = CARRERAS[0]
    codigo = "ART235-01-RECORD-ACADEMICO"
    uno = _texto(documentos.generar(codigo, _titular(carrera)))
    assert uno == _texto(documentos.generar(codigo, _titular(carrera)))
    assert uno != _texto(documentos.generar(codigo, _titular(carrera, numero=6)))
