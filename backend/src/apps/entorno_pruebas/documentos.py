"""Documentos PDF de muestra para los requisitos del Art. 235.

Contenido completo y coherente con la cuenta ficticia que los presenta
(nombre, cédula, carrera, fechas). Cada página lleva la leyenda de documento
de prueba, y las firmas son un trazo rotulado como simulado; solo la de la Secretaría
lleva nombre, el de la cuenta ficticia de esa carrera. No
reproducen certificados, sellos ni resoluciones reales.

Son deterministas: los mismos datos generan el mismo contenido.
"""

import io
import random
from dataclasses import dataclass
from datetime import date, timedelta

from django.utils.text import slugify
from reportlab.graphics.shapes import Drawing, Line, Path, String
from reportlab.lib.colors import HexColor, white
from reportlab.lib.enums import TA_CENTER, TA_JUSTIFY
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import cm
from reportlab.platypus import (
    KeepTogether,
    Paragraph,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

from core.adapters.pdf_institucional import (
    AZUL,
    DORADO,
    GRIS,
    LEYENDA_PRUEBA,
    MARGEN_INFERIOR,
    MARGEN_LATERAL,
    MARGEN_SUPERIOR,
    MarcoInstitucional,
)

HIELO = HexColor("#eef5fa")
LINEA = HexColor("#d1d5db")
TEXTO = HexColor("#1f2937")
ANCHO = A4[0] - 2 * MARGEN_LATERAL
MESES = (
    "enero febrero marzo abril mayo junio julio agosto septiembre octubre "
    "noviembre diciembre"
).split()

CUERPO = ParagraphStyle(
    "cuerpo",
    fontName="Helvetica",
    fontSize=10,
    leading=14.5,
    textColor=TEXTO,
    alignment=TA_JUSTIFY,
    spaceAfter=8,
)
TITULO = ParagraphStyle(
    "titulo",
    fontName="Helvetica-Bold",
    fontSize=15,
    leading=19,
    textColor=AZUL,
    alignment=TA_CENTER,
)
SUBTITULO = ParagraphStyle(
    "subtitulo",
    fontName="Helvetica",
    fontSize=9.5,
    leading=13,
    textColor=GRIS,
    alignment=TA_CENTER,
    spaceAfter=12,
)
SECCION = ParagraphStyle(
    "seccion",
    fontName="Helvetica-Bold",
    fontSize=10.5,
    leading=14,
    textColor=AZUL,
    spaceBefore=8,
    spaceAfter=5,
)
CELDA = ParagraphStyle(
    "celda", fontName="Helvetica", fontSize=8.5, leading=11, textColor=TEXTO
)
CELDA_CENTRO = ParagraphStyle("celda_centro", parent=CELDA, alignment=TA_CENTER)
CABECERA = ParagraphStyle(
    "cabecera", parent=CELDA_CENTRO, fontName="Helvetica-Bold", textColor=white
)
ETIQUETA = ParagraphStyle(
    "etiqueta", parent=CELDA, fontName="Helvetica-Bold", textColor=AZUL
)


@dataclass(frozen=True)
class Titular:
    """Datos ficticios de quien presenta el documento."""

    nombre: str
    cedula: str
    carrera: str  # código MOCK-…
    carrera_nombre: str
    facultad_nombre: str
    numero: int  # varía notas, tema y referencias entre estudiantes
    fecha: date  # fecha de emisión
    secretaria: str = ""  # cuenta ficticia que firma por la Secretaría


# --- Contenido por carrera ---------------------------------------------------

MALLAS = {
    "MOCK-COMPUTACION": (
        ("Matemática discreta", "Fundamentos de programación", "Cálculo diferencial"),
        ("Programación orientada a objetos", "Álgebra lineal", "Cálculo integral"),
        ("Estructuras de datos", "Estadística inferencial", "Sistemas digitales"),
        ("Bases de datos", "Arquitectura de computadores", "Métodos numéricos"),
        ("Ingeniería de software", "Sistemas operativos", "Redes de computadores"),
        ("Desarrollo web", "Inteligencia artificial", "Gestión de redes"),
        ("Sistemas distribuidos", "Seguridad informática", "Calidad de software"),
        (
            "Minería de datos",
            "Gestión de proyectos",
            "Diseño del trabajo de titulación",
        ),
    ),
    "MOCK-CONTABILIDAD": (
        ("Contabilidad básica", "Matemática financiera I", "Administración general"),
        ("Contabilidad intermedia", "Microeconomía", "Derecho mercantil"),
        ("Contabilidad de costos I", "Macroeconomía", "Estadística aplicada"),
        ("Contabilidad de costos II", "Legislación tributaria", "Finanzas I"),
        ("Contabilidad gubernamental", "Presupuestos", "Finanzas II"),
        ("Auditoría financiera I", "Control interno", "Tributación aplicada"),
        ("Auditoría financiera II", "Auditoría de gestión", "Análisis financiero"),
        (
            "Auditoría gubernamental",
            "Proyectos de inversión",
            "Diseño del trabajo de titulación",
        ),
    ),
}
TEMAS = {
    "MOCK-COMPUTACION": (
        "Aplicación web para la gestión de turnos en laboratorios académicos",
        "Sistema de recomendación de bibliografía mediante filtrado colaborativo",
        "Monitoreo de la calidad del aire con sensores de bajo costo",
        "Clasificación automática de solicitudes estudiantiles con texto en español",
        "Evaluación de la accesibilidad web en portales universitarios",
    ),
    "MOCK-CONTABILIDAD": (
        "Modelo de control interno para pequeñas empresas comerciales",
    ),
}
PRACTICAS = {
    "MOCK-COMPUTACION": (
        "Unidad de Sistemas de Información (entidad de muestra)",
        (
            ("Levantamiento de requisitos y documentación técnica", 48),
            ("Desarrollo de módulos web y pruebas unitarias", 96),
            ("Soporte a usuarios y mantenimiento de equipos", 56),
            ("Capacitación y elaboración del informe final", 40),
        ),
        "Alfabetización digital para adultos mayores",
    ),
    "MOCK-CONTABILIDAD": (
        "Departamento Financiero (entidad de muestra)",
        (
            ("Registro y clasificación de comprobantes", 72),
            ("Conciliaciones bancarias y control de inventario", 80),
            ("Preparación de declaraciones tributarias", 48),
            ("Elaboración del informe final", 40),
        ),
        "Asesoría contable básica para emprendimientos barriales",
    ),
}


# --- Piezas comunes ----------------------------------------------------------


def fecha_larga(valor: date) -> str:
    return f"{valor.day} de {MESES[valor.month - 1]} de {valor.year}"


def _numero(valor: float) -> str:
    return f"{valor:.2f}".replace(".", ",")


def _ficha(filas) -> Table:
    """Datos en dos columnas de etiqueta y valor."""
    celdas = [
        [Paragraph(x, ETIQUETA if i % 2 == 0 else CELDA) for i, x in enumerate(fila)]
        for fila in filas
    ]
    tabla = Table(celdas, colWidths=[ANCHO * p for p in (0.17, 0.39, 0.17, 0.27)])
    tabla.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, -1), HIELO),
                ("LINEBEFORE", (0, 0), (0, -1), 2.5, DORADO),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]
        )
    )
    return tabla


def _ficha_titular(t: Titular, *extra) -> Table:
    return _ficha(
        [
            ("Estudiante", t.nombre, "Cédula", t.cedula),
            ("Carrera", t.carrera_nombre, "Emisión", fecha_larga(t.fecha)),
            *extra,
        ]
    )


def _tabla(
    cabeceras, filas, proporciones, *, izquierda=(0,), total=False, relleno=3
) -> Table:
    datos = [[Paragraph(c, CABECERA) for c in cabeceras]]
    for fila in filas:
        datos.append(
            [
                Paragraph(str(v), CELDA if i in izquierda else CELDA_CENTRO)
                for i, v in enumerate(fila)
            ]
        )
    tabla = Table(datos, colWidths=[ANCHO * p for p in proporciones], repeatRows=1)
    estilo = [
        ("BACKGROUND", (0, 0), (-1, 0), AZUL),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [white, HIELO]),
        ("LINEBELOW", (0, 0), (-1, -1), 0.4, LINEA),
        ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
        ("TOPPADDING", (0, 0), (-1, -1), relleno),
        ("BOTTOMPADDING", (0, 0), (-1, -1), relleno),
    ]
    if total:
        estilo.append(("LINEABOVE", (0, -1), (-1, -1), 1.2, DORADO))
    tabla.setStyle(TableStyle(estilo))
    return tabla


def _firma(cargo: str, nombre: str = "") -> Drawing:
    """Trazo de muestra: indica dónde iría la firma, sin imitar ninguna real."""
    ancho, alto = 6.5 * cm, 2.6 * cm
    dibujo = Drawing(ancho, alto)
    trazo = Path(strokeColor=AZUL, strokeWidth=1.2, fillColor=None)
    x, y = ancho * 0.28, alto * 0.62
    trazo.moveTo(x, y)
    trazo.curveTo(x + 12, y + 28, x + 24, y - 16, x + 34, y + 8)
    trazo.curveTo(x + 42, y + 24, x + 50, y - 10, x + 62, y + 6)
    trazo.curveTo(x + 70, y + 14, x + 78, y - 2, x + 92, y + 4)
    dibujo.add(trazo)
    dibujo.add(Line(0, 34, ancho, 34, strokeColor=GRIS, strokeWidth=0.6))
    centro = ancho / 2
    dibujo.add(
        String(
            centro,
            22,
            f"{nombre} · {cargo}" if nombre else cargo,
            fontName="Helvetica-Bold",
            fontSize=8.5,
            fillColor=AZUL,
            textAnchor="middle",
        )
    )
    dibujo.add(
        String(
            centro,
            11,
            "Firma simulada de muestra",
            fontName="Helvetica-Oblique",
            fontSize=7.5,
            fillColor=GRIS,
            textAnchor="middle",
        )
    )
    return dibujo


def _firmas(*firmantes) -> Table:
    """Cada firmante es un cargo o un par (cargo, nombre)."""
    firmas = [_firma(*((f,) if isinstance(f, str) else f)) for f in firmantes]
    tabla = Table([firmas], colWidths=[ANCHO / len(firmas)] * len(firmas))
    tabla.setStyle(TableStyle([("ALIGN", (0, 0), (-1, -1), "CENTER")]))
    return tabla


def _pdf(t: Titular, *, titulo, referencia, nombre, contenido) -> io.BytesIO:
    buffer = io.BytesIO()
    documento = SimpleDocTemplate(
        buffer,
        pagesize=A4,
        leftMargin=MARGEN_LATERAL,
        rightMargin=MARGEN_LATERAL,
        topMargin=MARGEN_SUPERIOR,
        bottomMargin=MARGEN_INFERIOR,
        title=titulo,
        author="SGT-SIAAF (entorno de pruebas)",
        subject=LEYENDA_PRUEBA,
        pageCompression=1,
    )
    marco = MarcoInstitucional(
        facultad=t.facultad_nombre,
        carrera=t.carrera_nombre,
        pie=f"{referencia} · SGT-SIAAF",
        leyenda=LEYENDA_PRUEBA,
    )
    documento.build(
        [
            Paragraph(titulo, TITULO),
            Paragraph(f"Referencia {referencia}", SUBTITULO),
            *contenido,
        ],
        onFirstPage=marco,
        onLaterPages=marco,
    )
    buffer.seek(0)
    buffer.name = f"{nombre}-{slugify(t.nombre)}.pdf"
    return buffer


def _referencia(prefijo: str, t: Titular) -> str:
    return f"{prefijo}-{t.fecha.year}-{t.numero:04d}"


def _periodos(fin: date, cantidad: int) -> list[str]:
    """Periodos académicos semestrales, del más antiguo al último terminado."""
    anio, primero = (fin.year, True) if fin.month >= 9 else (fin.year, False)
    resultado = []
    for _ in range(cantidad):
        if primero:
            resultado.append(f"Abr – Ago {anio}")
        else:
            resultado.append(f"Oct {anio - 1} – Feb {anio}")
            anio -= 1
        primero = not primero
    return resultado[::-1]


# --- Documentos --------------------------------------------------------------


def record_academico(t: Titular) -> io.BytesIO:
    azar = random.Random(f"record-{t.numero}")  # nosec B311 - datos de muestra
    malla = MALLAS[t.carrera]
    filas, notas = [], []
    for ciclo, (periodo, materias) in enumerate(
        zip(_periodos(t.fecha, len(malla)), malla, strict=True), start=1
    ):
        for materia in materias:
            nota = round(azar.uniform(7.4, 9.8), 2)
            notas.append(nota)
            filas.append(
                (
                    ciclo,
                    materia,
                    periodo,
                    azar.choice((4, 5, 6)),
                    _numero(nota),
                    "Aprobada",
                )
            )
    promedio = sum(notas) / len(notas)
    creditos = sum(f[3] for f in filas)
    return _pdf(
        t,
        titulo="RÉCORD ACADÉMICO",
        referencia=_referencia("REC", t),
        nombre="record-academico",
        contenido=[
            _ficha_titular(
                t,
                ("Modalidad", "Presencial", "Estado", "Malla curricular aprobada"),
            ),
            Paragraph("Asignaturas aprobadas", SECCION),
            _tabla(
                ("Ciclo", "Asignatura", "Periodo", "Créditos", "Nota / 10", "Estado"),
                filas,
                (0.08, 0.40, 0.19, 0.10, 0.11, 0.12),
                izquierda=(1,),
                relleno=0.8,
            ),
            KeepTogether(
                [
                    Paragraph("Resumen", SECCION),
                    _tabla(
                        ("Asignaturas", "Créditos", "Promedio general", "Reprobadas"),
                        [(len(filas), creditos, f"{_numero(promedio)} / 10", 0)],
                        (0.25, 0.25, 0.25, 0.25),
                        izquierda=(),
                    ),
                    Spacer(1, 4),
                    Paragraph(
                        f"La Secretaría de la Carrera de {t.carrera_nombre} hace constar "
                        f"que <b>{t.nombre}</b> aprobó las {len(filas)} asignaturas "
                        "registradas en este récord y completó la malla curricular, por "
                        "lo que puede continuar con su proceso de titulación.",
                        CUERPO,
                    ),
                    _firmas(("Secretaría de Carrera", t.secretaria)),
                ]
            ),
        ],
    )


def practicas_vinculacion(t: Titular) -> io.BytesIO:
    azar = random.Random(f"practicas-{t.numero}")  # nosec B311 - datos de muestra
    entidad, actividades, proyecto = PRACTICAS[t.carrera]
    horas = sum(h for _, h in actividades)
    inicio = date(t.fecha.year - 1, 4, 14)
    fin = inicio + timedelta(weeks=12)
    criterios = (
        "Cumplimiento de actividades",
        "Calidad técnica del trabajo",
        "Puntualidad y responsabilidad",
        "Trabajo en equipo",
    )
    evaluacion = [(c, _numero(round(azar.uniform(8.6, 9.9), 2))) for c in criterios]
    return _pdf(
        t,
        titulo="CERTIFICADO DE PRÁCTICAS PREPROFESIONALES Y VINCULACIÓN",
        referencia=_referencia("PPV", t),
        nombre="certificado-practicas-vinculacion",
        contenido=[
            _ficha_titular(
                t,
                (
                    "Entidad",
                    entidad,
                    "Horas",
                    f"{horas} de práctica + 96 de vinculación",
                ),
                (
                    "Periodo",
                    f"{fecha_larga(inicio)} al {fecha_larga(fin)}",
                    "Resultado",
                    "Aprobado",
                ),
            ),
            Spacer(1, 10),
            Paragraph(
                f"Se certifica que <b>{t.nombre}</b>, estudiante de la Carrera de "
                f"{t.carrera_nombre}, cumplió las prácticas preprofesionales y las "
                "actividades de vinculación con la sociedad que exige su plan de "
                "estudios, según el siguiente detalle.",
                CUERPO,
            ),
            Paragraph("1. Prácticas preprofesionales", SECCION),
            _tabla(
                ("Actividad desarrollada", "Horas"),
                [*actividades, ("<b>Total de horas</b>", f"<b>{horas}</b>")],
                (0.8, 0.2),
                total=True,
            ),
            Paragraph("2. Vinculación con la sociedad", SECCION),
            _tabla(
                ("Proyecto", "Participación", "Horas"),
                [(proyecto, "Integrante del equipo ejecutor", 96)],
                (0.5, 0.3, 0.2),
            ),
            Paragraph("3. Evaluación del desempeño", SECCION),
            _tabla(("Criterio", "Calificación / 10"), evaluacion, (0.7, 0.3)),
            Spacer(1, 6),
            _firmas(
                "Responsable de prácticas",
                ("Secretaría de Carrera", t.secretaria),
            ),
        ],
    )


def idioma_b1(t: Titular) -> io.BytesIO:
    azar = random.Random(f"idioma-{t.numero}")  # nosec B311 - datos de muestra
    destrezas = (
        (
            "Comprensión auditiva",
            "Comprende las ideas principales de un discurso claro.",
        ),
        (
            "Comprensión de lectura",
            "Comprende textos de uso cotidiano y de su especialidad.",
        ),
        ("Expresión oral", "Participa en conversaciones sobre temas conocidos."),
        ("Expresión escrita", "Redacta textos sencillos y bien enlazados."),
    )
    puntajes = [azar.randint(74, 95) for _ in destrezas]
    promedio = sum(puntajes) / len(puntajes)
    examen = t.fecha - timedelta(days=24)
    return _pdf(
        t,
        titulo="CERTIFICADO DE SUFICIENCIA EN IDIOMA EXTRANJERO",
        referencia=_referencia("IDI", t),
        nombre="certificado-idioma-b1",
        contenido=[
            _ficha_titular(
                t,
                ("Idioma", "Inglés", "Nivel", "B1 (MCER)"),
                ("Evaluación", fecha_larga(examen), "Resultado", "Aprobado"),
            ),
            Spacer(1, 10),
            Paragraph(
                f"Se certifica que <b>{t.nombre}</b> rindió la evaluación de suficiencia "
                "en idioma inglés y alcanzó el nivel <b>B1</b> del Marco Común Europeo "
                "de Referencia para las Lenguas (MCER), requerido para la titulación de "
                "tercer nivel.",
                CUERPO,
            ),
            Paragraph("Resultados por destreza", SECCION),
            _tabla(
                ("Destreza", "Descriptor del nivel B1", "Puntaje / 100"),
                [(d, x, p) for (d, x), p in zip(destrezas, puntajes, strict=True)]
                + [("<b>Promedio</b>", "", f"<b>{_numero(promedio)}</b>")],
                (0.26, 0.54, 0.20),
                izquierda=(0, 1),
                total=True,
            ),
            Paragraph("Escala de calificación", SECCION),
            _tabla(
                ("Rango", "Equivalencia"),
                [("70 – 100", "Nivel B1 alcanzado"), ("0 – 69", "Nivel no alcanzado")],
                (0.3, 0.7),
                izquierda=(1,),
            ),
            Spacer(1, 10),
            Paragraph(
                "El puntaje mínimo de aprobación es de 70 sobre 100 en el promedio "
                "general, sin destrezas por debajo de 60 puntos.",
                CUERPO,
            ),
            Spacer(1, 10),
            _firmas("Coordinación de idiomas"),
        ],
    )


def director_trabajo(t: Titular) -> io.BytesIO:
    azar = random.Random(f"director-{t.numero}")  # nosec B311 - datos de muestra
    temas = TEMAS[t.carrera]
    tema = temas[t.numero % len(temas)]
    inicio = t.fecha - timedelta(days=210)
    etapas = (
        ("Revisión de literatura y marco teórico", 0, 45),
        ("Metodología y recolección de información", 46, 95),
        ("Desarrollo y análisis de resultados", 96, 170),
        ("Discusión, conclusiones y documento final", 171, 203),
    )
    return _pdf(
        t,
        titulo="CERTIFICADO DEL DIRECTOR DEL TRABAJO DE TITULACIÓN",
        referencia=_referencia("DIR", t),
        nombre="certificado-director-trabajo",
        contenido=[
            _ficha_titular(
                t,
                ("Modalidad", "Trabajo de Integración Curricular", "Avance", "100 %"),
                ("Tema", tema, "Similitud", f"{azar.randint(3, 8)} %"),
            ),
            Spacer(1, 10),
            Paragraph(
                "En calidad de Director del Trabajo de Integración Curricular, certifico "
                f"que <b>{t.nombre}</b> desarrolló y concluyó, bajo mi dirección, el "
                f"trabajo titulado <b>«{tema}»</b>. El documento cumple los requisitos "
                "académicos, metodológicos y de forma establecidos por la carrera.",
                CUERPO,
            ),
            Paragraph("Cumplimiento del cronograma", SECCION),
            _tabla(
                ("Etapa", "Inicio", "Fin", "Cumplimiento"),
                [
                    (
                        etapa,
                        (inicio + timedelta(days=a)).strftime("%d/%m/%Y"),
                        (inicio + timedelta(days=b)).strftime("%d/%m/%Y"),
                        "100 %",
                    )
                    for etapa, a, b in etapas
                ],
                (0.49, 0.17, 0.17, 0.17),
            ),
            Paragraph("Verificación del documento final", SECCION),
            _tabla(
                ("Aspecto revisado", "Resultado"),
                [
                    ("Coherencia entre objetivos, metodología y resultados", "Cumple"),
                    ("Citas y referencias en el formato solicitado", "Cumple"),
                    ("Informe de similitud dentro del límite permitido", "Cumple"),
                    ("Redacción, ortografía y estructura", "Cumple"),
                ],
                (0.75, 0.25),
            ),
            Spacer(1, 10),
            Paragraph(
                "Por lo expuesto, autorizo su presentación para que continúe el trámite "
                "de titulación correspondiente.",
                CUERPO,
            ),
            _firmas("Director del Trabajo de Titulación"),
        ],
    )


def no_adeudar_tesoreria(t: Titular) -> io.BytesIO:
    conceptos = (
        ("Matrícula y aranceles", "Todos los periodos cursados"),
        ("Segunda y tercera matrícula", "No registra"),
        ("Biblioteca: préstamos y multas", "Sin préstamos vigentes"),
        ("Laboratorios y equipos", "Sin novedades"),
        ("Bienestar universitario", "Sin valores pendientes"),
    )
    return _pdf(
        t,
        titulo="CERTIFICADO DE NO ADEUDAR A LA INSTITUCIÓN",
        referencia=_referencia("TES", t),
        nombre="certificado-no-adeudar",
        contenido=[
            _ficha_titular(
                t,
                (
                    "Vigencia",
                    f"Hasta el {fecha_larga(t.fecha + timedelta(days=60))}",
                    "Saldo",
                    "USD 0,00",
                ),
            ),
            Spacer(1, 10),
            Paragraph(
                f"Revisados los registros de muestra correspondientes a <b>{t.nombre}</b>, "
                f"con cédula {t.cedula}, se certifica que a la fecha de emisión "
                "<b>no mantiene valores pendientes de pago</b> por los conceptos que se "
                "detallan.",
                CUERPO,
            ),
            Paragraph("Estado de cuenta", SECCION),
            _tabla(
                ("Concepto", "Detalle", "Saldo (USD)", "Estado"),
                [(c, d, "0,00", "Al día") for c, d in conceptos]
                + [("<b>Total adeudado</b>", "", "<b>0,00</b>", "<b>Al día</b>")],
                (0.34, 0.34, 0.16, 0.16),
                izquierda=(0, 1),
                total=True,
            ),
            Spacer(1, 12),
            Paragraph(
                "Este certificado se emite a petición del interesado para su trámite de "
                "titulación. Cualquier valor generado después de la fecha de emisión "
                "requiere un certificado nuevo.",
                CUERPO,
            ),
            Spacer(1, 14),
            _firmas("Tesorería"),
        ],
    )


#: Un documento por cada requisito base del catálogo (migración 0002 de peticiones).
GENERADORES = {
    "ART235-01-RECORD-ACADEMICO": record_academico,
    "ART235-02-PRACTICAS-VINCULACION": practicas_vinculacion,
    "ART235-03-IDIOMA-B1": idioma_b1,
    "ART235-04-DIRECTOR-TRABAJO": director_trabajo,
    "ART235-05-TESORERIA": no_adeudar_tesoreria,
}


def generar(codigo_requisito: str, titular: Titular) -> io.BytesIO:
    """PDF del requisito, listo para `cargar_documento` (con `.name`)."""
    return GENERADORES[codigo_requisito](titular)
