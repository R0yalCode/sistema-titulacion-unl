"""Marco común de los PDF institucionales: banda con logotipo, pie y leyenda.

Lo comparten las resoluciones que emite el sistema y los documentos de
prueba, para que todos tengan la misma presentación. El logotipo es el mismo
recurso que usa el frontend (texto blanco, por eso va sobre la banda azul).
"""

import logging
from pathlib import Path

from reportlab.lib.colors import HexColor, white
from reportlab.lib.units import cm
from reportlab.lib.utils import simpleSplit

from core.adapters.entorno_demo import (
    ENTORNO_DESARROLLO,
    IdentidadNoVerificable,
    leer_identidad_base,
)

logger = logging.getLogger(__name__)

LEYENDA_PRUEBA = "DOCUMENTO DE PRUEBA — SIN VALIDEZ OFICIAL"
LOGO = Path(__file__).parent / "recursos" / "logo-unl.png"

AZUL = HexColor("#13294b")
DORADO = HexColor("#c8a333")
GRIS = HexColor("#646d7c")
ROJO = HexColor("#991b1b")

ALTO_BANDA = 2.3 * cm
#: Márgenes que debe usar el documento para no pisar la banda ni el pie.
MARGEN_SUPERIOR = 3.7 * cm
MARGEN_INFERIOR = 2.2 * cm
MARGEN_LATERAL = 2 * cm


def leyenda_del_entorno() -> str | None:
    """Leyenda de prueba si la base está registrada como desarrollo.

    Así, ningún documento emitido en un entorno de demostración puede
    confundirse con uno oficial. En producción no aparece.
    """
    try:
        es_desarrollo = leer_identidad_base() == ENTORNO_DESARROLLO
    except IdentidadNoVerificable:
        logger.warning("No se pudo leer la identidad de la base para el PDF.")
        return None
    return LEYENDA_PRUEBA if es_desarrollo else None


class MarcoInstitucional:
    """Callback `onFirstPage`/`onLaterPages` de ReportLab."""

    def __init__(self, *, facultad="", carrera="", pie="", leyenda=None):
        self.facultad = facultad
        self.carrera = carrera
        self.pie = pie
        self.leyenda = leyenda

    def __call__(self, canvas, doc):
        ancho, alto = doc.pagesize
        canvas.saveState()
        canvas.setFillColor(AZUL)
        canvas.rect(0, alto - ALTO_BANDA, ancho, ALTO_BANDA, stroke=0, fill=1)
        canvas.setFillColor(DORADO)
        canvas.rect(0, alto - ALTO_BANDA - 2.5, ancho, 2.5, stroke=0, fill=1)
        canvas.drawImage(
            str(LOGO),
            MARGEN_LATERAL,
            alto - ALTO_BANDA + 0.4 * cm,
            height=1.5 * cm,
            width=1.5 * cm * 415 / 138,
            mask="auto",
        )
        derecha = ancho - MARGEN_LATERAL
        canvas.setFillColor(white)
        y = alto - 0.85 * cm
        canvas.setFont("Helvetica-Bold", 9)
        for linea in simpleSplit(self.facultad, "Helvetica-Bold", 9, 10.5 * cm)[:2]:
            canvas.drawRightString(derecha, y, linea)
            y -= 11
        if self.carrera:
            canvas.setFont("Helvetica", 9)
            canvas.drawRightString(derecha, y, f"Carrera de {self.carrera}")
        if self.leyenda:
            canvas.setFillColor(ROJO)
            canvas.setFont("Helvetica-Bold", 7.5)
            canvas.drawCentredString(
                ancho / 2, alto - ALTO_BANDA - 0.55 * cm, self.leyenda
            )

        canvas.setStrokeColor(DORADO)
        canvas.setLineWidth(0.7)
        canvas.line(MARGEN_LATERAL, 1.6 * cm, derecha, 1.6 * cm)
        canvas.setFillColor(GRIS)
        canvas.setFont("Helvetica", 7)
        canvas.drawString(MARGEN_LATERAL, 1.2 * cm, self.pie)
        canvas.drawRightString(derecha, 1.2 * cm, f"Página {canvas.getPageNumber()}")
        if self.leyenda:
            canvas.drawCentredString(ancho / 2, 0.8 * cm, self.leyenda)
        canvas.restoreState()
