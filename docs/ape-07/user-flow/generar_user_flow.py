#!/usr/bin/env python3
"""Genera user_flow.svg: flujo «Cargar un documento de titulación» (APE 07).

Uso:  python3 docs/ape-07/user-flow/generar_user_flow.py
El SVG se escribe junto a este script. Para el PNG se renderiza el SVG con un
navegador (ver README.md de esta carpeta). Solo usa la biblioteca estándar.

Cada nodo describe una pantalla, acción o respuesta real del sistema
(verificadas en develop c56e0a8: PeticionesPage, CargarDocumentoDialog,
FileUpload, lib/files.ts, api/endpoints/peticiones.ts).
"""
from pathlib import Path
from xml.sax.saxutils import escape

W = 1500
TOP = 210          # inicio de la primera fila
ROW = 92           # separación vertical entre filas
LANES = {"U": 250, "S": 735, "E": 1225}   # centro x de cada carril
WIDTH = {"U": 360, "S": 420, "E": 380}
H = 64             # alto de un nodo rectangular

COL = {
    "navy": "#13294b", "primary": "#004c7b", "text": "#1f2937", "muted": "#4b5563",
    "user_bg": "#eef5fa", "user_bd": "#004c7b",
    "sys_bg": "#ffffff", "sys_bd": "#13294b",
    "dec_bg": "#fffbeb", "dec_bd": "#b45309",
    "err_bg": "#fef2f2", "err_bd": "#b91c1c", "err_tx": "#991b1b",
    "ok_bg": "#ecfdf5", "ok_bd": "#15803d", "ok_tx": "#065f46",
    "load_bg": "#dbeafe", "load_tx": "#1e40af",
}

# id: (carril, fila, tipo, líneas, etiqueta opcional)
NODES = {
    "inicio":   ("U", 0, "start", ["Inicia sesión", "(credenciales + segundo factor)"], None),
    "portal":   ("S", 1, "sys", ["Redirige al portal del estudiante", "/estudiante (AppShell)"], None),
    "menu":     ("U", 2, "user", ["Elige «Documentos»", "en el menú lateral"], None),
    "cargando": ("S", 3, "sys", ["GET /api/v1/expedientes/{id}/", "Skeleton «Cargando peticiones…»"], "CARGA"),
    "ok_lista": ("S", 4, "dec", ["¿Respuesta", "correcta?"], None),
    "err_lista": ("E", 4, "err", ["QueryErrorView: sin permiso (403),", "no encontrado (404) o servicio", "no disponible (5xx) + «Reintentar»"], "ERROR"),
    "lista":    ("S", 5, "screen", ["PANTALLA 1 · Peticiones documentales", "DataList + StatusBadge por requisito"], None),
    "admite":   ("S", 6, "dec", ["¿Estado admite", "carga?"], None),
    "seguim":   ("E", 6, "info", ["Solo «Ver seguimiento»", "(estado Legalizado o Verificado)"], None),
    "pulsa":    ("U", 7, "user", ["Pulsa «Cargar documento:", "<requisito>»"], None),
    "dialogo":  ("S", 8, "screen", ["PANTALLA 2 · Diálogo «Cargar documento»", "Modal + FileUpload (solo PDF ≤ 10 MB)"], None),
    "elige":    ("U", 9, "user", ["Arrastra o selecciona", "un archivo PDF"], None),
    "valido":   ("S", 10, "dec", ["¿PDF válido?", "(tipo, firma y", "tamaño ≤ 10 MB)"], None),
    "err_arch": ("E", 10, "err", ["Error junto al archivo, p. ej.", "«El archivo debe pesar como", "máximo 10 MB.» No se envía nada"], "ERROR"),
    "revisa":   ("U", 11, "user", ["Revisa la vista previa, confirma", "y pulsa «Cargar documento»"], None),
    "post":     ("S", 12, "sys", ["POST /api/v1/peticiones/{id}/documento/", "multipart (archivo) · progreso real"], "CARGA"),
    "resp":     ("S", 13, "dec", ["¿Respuesta del", "servidor?"], None),
    "err_post": ("E", 13, "err", ["400 / 403 / 404 / 5xx: mensaje", "en la tarjeta del archivo", "+ «Reintentar»"], "ERROR"),
    "exito":    ("S", 14, "ok", ["201 · «Documento cargado (versión N).»", "La petición pasa a «Cargado»"], "ÉXITO"),
    "err_401":  ("E", 14, "err", ["401: sesión expirada →", "/sesion-expirada (volver a ingresar)"], "ERROR"),
}

# (origen, destino, etiqueta, modo)
EDGES = [
    ("inicio", "portal", None, "down"),
    ("portal", "menu", None, "down"),
    ("menu", "cargando", None, "down"),
    ("cargando", "ok_lista", None, "down"),
    ("ok_lista", "lista", "Sí", "down"),
    ("ok_lista", "err_lista", "No", "right"),
    ("lista", "admite", None, "down"),
    ("admite", "seguim", "No", "right"),
    ("admite", "pulsa", "Sí", "down"),
    ("pulsa", "dialogo", None, "down"),
    ("dialogo", "elige", None, "down"),
    ("elige", "valido", None, "down"),
    ("valido", "err_arch", "No", "right"),
    ("valido", "revisa", "Sí", "down"),
    ("err_arch", "elige", "Elegir otro archivo", "back"),
    ("revisa", "post", None, "down"),
    ("post", "resp", None, "down"),
    ("resp", "err_post", "Error", "right"),
    ("resp", "exito", "201", "down"),
    ("resp", "err_401", "401", "right2"),
    ("err_post", "revisa", "Reintentar", "back"),
]


def center(nid):
    lane, row, *_ = NODES[nid]
    return LANES[lane], TOP + row * ROW + H / 2


def half_h(nid):
    return 40 if NODES[nid][2] == "dec" else H / 2


def half_w(nid):
    return 108 if NODES[nid][2] == "dec" else WIDTH[NODES[nid][0]] / 2


def text_block(x, y, lines, color, size=15, bold_first=False):
    out = []
    n = len(lines)
    start = y - (n - 1) * (size + 3) / 2 + size * 0.35
    for i, line in enumerate(lines):
        weight = "700" if (bold_first and i == 0) else "400"
        out.append(
            f'<text x="{x}" y="{start + i * (size + 3):.1f}" text-anchor="middle" '
            f'font-size="{size}" font-weight="{weight}" fill="{color}">{escape(line)}</text>'
        )
    return "\n".join(out)


def node_svg(nid):
    lane, row, kind, lines, tag = NODES[nid]
    cx, cy = center(nid)
    w = WIDTH[lane]
    x, y = cx - w / 2, cy - H / 2
    parts = []
    if kind == "dec":
        hw, hh = half_w(nid), half_h(nid)
        parts.append(
            f'<polygon points="{cx},{cy-hh} {cx+hw},{cy} {cx},{cy+hh} {cx-hw},{cy}" '
            f'fill="{COL["dec_bg"]}" stroke="{COL["dec_bd"]}" stroke-width="2"/>'
        )
        parts.append(text_block(cx, cy, lines, COL["text"], 14))
        return "\n".join(parts)
    style = {
        "start": (COL["navy"], COL["navy"], "#ffffff", 32),
        "user": (COL["user_bg"], COL["user_bd"], COL["text"], 10),
        "sys": (COL["sys_bg"], COL["sys_bd"], COL["text"], 10),
        "screen": (COL["sys_bg"], COL["primary"], COL["navy"], 10),
        "err": (COL["err_bg"], COL["err_bd"], COL["err_tx"], 10),
        "ok": (COL["ok_bg"], COL["ok_bd"], COL["ok_tx"], 32),
        "info": ("#f8fafc", "#78818f", COL["muted"], 10),
    }[kind]
    bg, bd, tx, r = style
    sw = 3 if kind == "screen" else 2
    dash = ' stroke-dasharray="6 4"' if kind == "info" else ""
    parts.append(
        f'<rect x="{x}" y="{y}" width="{w}" height="{H}" rx="{r}" fill="{bg}" '
        f'stroke="{bd}" stroke-width="{sw}"{dash}/>'
    )
    size = 14 if len(lines) == 3 else 15
    hh = H + (6 if len(lines) == 3 else 0)
    if len(lines) == 3:
        parts[-1] = parts[-1].replace(f'height="{H}"', f'height="{hh}"').replace(f'y="{y}"', f'y="{y-3}"')
    parts.append(text_block(cx, cy, lines, tx, size, bold_first=(kind == "screen")))
    if tag:
        tag_col = {"CARGA": (COL["load_bg"], COL["load_tx"]), "ERROR": (COL["err_bd"], "#ffffff"),
                   "ÉXITO": (COL["ok_bd"], "#ffffff")}[tag]
        texto = f"Estado: {tag.lower()}"
        tw = 14 + 6.9 * len(texto)
        tx0 = x + w - tw - 10
        parts.append(
            f'<rect x="{tx0}" y="{y - 12}" width="{tw}" height="20" rx="10" fill="{tag_col[0]}"/>'
            f'<text x="{tx0 + tw / 2}" y="{y + 2.5}" text-anchor="middle" font-size="11.5" '
            f'font-weight="700" fill="{tag_col[1]}">{escape(texto)}</text>'
        )
    return "\n".join(parts)


def label(x, y, text):
    w = 8 + 7.6 * len(text)
    return (
        f'<rect x="{x - w / 2}" y="{y - 11}" width="{w}" height="19" rx="4" fill="#ffffff" stroke="#cbd5e1"/>'
        f'<text x="{x}" y="{y + 3}" text-anchor="middle" font-size="12.5" font-weight="700" '
        f'fill="{COL["navy"]}">{escape(text)}</text>'
    )


def edge_svg(a, b, text, mode):
    ax, ay = center(a)
    bx, by = center(b)
    d, lab = "", None
    if mode == "down":
        y1 = ay + half_h(a)
        y2 = by - half_h(b) - (3 if len(NODES[b][3]) == 3 else 0)
        if ax == bx:
            d = f"M{ax},{y1} L{bx},{y2}"
            lab = (ax + 18, (y1 + y2) / 2) if text else None
        else:
            my = (y1 + y2) / 2
            d = f"M{ax},{y1} L{ax},{my} L{bx},{my} L{bx},{y2}"
            lab = ((ax + bx) / 2, my) if text else None
    elif mode == "right":
        x1 = ax + half_w(a)
        x2 = bx - half_w(b)
        d = f"M{x1},{ay} L{x2},{by}"
        lab = ((x1 + x2) / 2, ay - 14) if text else None
    elif mode == "right2":
        x1 = ax + half_w(a) * 0.5
        y1 = ay + half_h(a) * 0.5
        x2 = bx - half_w(b)
        vx = (LANES["S"] + WIDTH["S"] / 2 + LANES["E"] - WIDTH["E"] / 2) / 2
        d = f"M{x1},{y1} L{vx},{y1} L{vx},{by} L{x2},{by}"
        lab = (vx, (y1 + by) / 2 + 4) if text else None
    elif mode == "back":
        x1 = bx + 0  # se dibuja desde el borde derecho del nodo de error
        sx = ax + half_w(a)
        rx = W - 28
        tx = bx + half_w(b)
        d = f"M{sx},{ay} L{rx},{ay} L{rx},{by - 14} L{tx},{by - 14}"
        lab = ((LANES['S'] + tx) / 2 + 40, by - 14) if text else None
    dash = ' stroke-dasharray="7 5"' if mode == "back" else ""
    color = COL["err_bd"] if mode == "back" else "#334155"
    marker = "flechaRoja" if mode == "back" else "flecha"
    out = f'<path d="{d}" fill="none" stroke="{color}" stroke-width="2"{dash} marker-end="url(#{marker})"/>'
    if lab:
        out += label(lab[0], lab[1], text)
    return out


def legend(y):
    items = [
        ("user", "Acción del estudiante"), ("sys", "Respuesta del sistema"),
        ("screen", "Pantalla"), ("dec", "Decisión"), ("err", "Estado de error"), ("ok", "Estado de éxito"),
    ]
    out, x = [], 60
    for kind, txt in items:
        fill, stroke = {
            "user": (COL["user_bg"], COL["user_bd"]), "sys": (COL["sys_bg"], COL["sys_bd"]),
            "screen": (COL["sys_bg"], COL["primary"]), "dec": (COL["dec_bg"], COL["dec_bd"]),
            "err": (COL["err_bg"], COL["err_bd"]), "ok": (COL["ok_bg"], COL["ok_bd"]),
        }[kind]
        if kind == "dec":
            out.append(f'<polygon points="{x+14},{y-12} {x+28},{y} {x+14},{y+12} {x},{y}" fill="{fill}" stroke="{stroke}" stroke-width="2"/>')
        else:
            out.append(f'<rect x="{x}" y="{y-11}" width="28" height="22" rx="5" fill="{fill}" stroke="{stroke}" stroke-width="{3 if kind == "screen" else 2}"/>')
        out.append(f'<text x="{x+38}" y="{y+5}" font-size="14" fill="{COL["text"]}">{txt}</text>')
        x += 50 + 8.2 * len(txt)
    out.append(f'<rect x="{x}" y="{y-10}" width="92" height="20" rx="10" fill="{COL["load_bg"]}"/>'
               f'<text x="{x+46}" y="{y+4.5}" text-anchor="middle" font-size="11.5" font-weight="700" fill="{COL["load_tx"]}">Estado: carga</text>')
    return "\n".join(out)


def build():
    rows = max(r for _, r, *_ in NODES.values()) + 1
    height = TOP + rows * ROW + 40
    s = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{height}" viewBox="0 0 {W} {height}" '
        'font-family="Liberation Sans, Arial, Helvetica, sans-serif">',
        '<defs>'
        '<marker id="flecha" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">'
        '<path d="M0,0 L10,5 L0,10 z" fill="#334155"/></marker>'
        '<marker id="flechaRoja" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">'
        f'<path d="M0,0 L10,5 L0,10 z" fill="{COL["err_bd"]}"/></marker>'
        '</defs>',
        f'<rect width="{W}" height="{height}" fill="#ffffff"/>',
        f'<text x="40" y="46" font-size="26" font-weight="700" fill="{COL["navy"]}">'
        'User flow · Cargar un documento de titulación (SGT-SIAAF)</text>',
        f'<text x="40" y="76" font-size="15" fill="{COL["text"]}"><tspan font-weight="700">Actor:</tspan> Estudiante '
        '(rol ESTUDIANTE)   <tspan font-weight="700">Objetivo:</tspan> registrar el PDF de un requisito como nueva '
        'versión vigente de su petición documental</text>',
        f'<text x="40" y="100" font-size="15" fill="{COL["text"]}"><tspan font-weight="700">Punto de entrada:</tspan> '
        'portal del estudiante → menú «Documentos» (/expedientes/:id/peticiones)   '
        '<tspan font-weight="700">Feature:</tspan> FE-04 / vista V-05</text>',
        legend(132),
    ]
    lane_titles = {"U": "Estudiante (acciones)", "S": "Sistema (interfaz + API)", "E": "Estados alternativos y de error"}
    for k, cx in LANES.items():
        w = WIDTH[k] + 40
        s.append(f'<rect x="{cx - w/2}" y="{TOP - 42}" width="{w}" height="{rows * ROW + 50}" rx="12" fill="#f8fafc" stroke="#e2e8f0"/>')
        s.append(f'<text x="{cx}" y="{TOP - 18}" text-anchor="middle" font-size="15" font-weight="700" fill="{COL["navy"]}">{lane_titles[k]}</text>')
    for e in EDGES:
        s.append(edge_svg(*e))
    for nid in NODES:
        s.append(node_svg(nid))
    s.append("</svg>")
    return "\n".join(s)


if __name__ == "__main__":
    out = Path(__file__).with_name("user_flow.svg")
    out.write_text(build(), encoding="utf-8")
    print(out)
