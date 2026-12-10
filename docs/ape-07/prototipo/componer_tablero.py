#!/usr/bin/env python3
"""Compone prototipo_flujo.png: los dos estados conectados, escritorio y móvil.

Requiere Pillow. Uso: python3 docs/ape-07/prototipo/componer_tablero.py
Entradas: las cuatro exportaciones PNG de esta carpeta (ver README.md).
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

AQUI = Path(__file__).parent
FUENTE = "/usr/share/fonts/truetype/liberation/LiberationSans-Bold.ttf"
FUENTE_R = "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf"
NAVY, PRIMARY, GRIS = (19, 41, 75), (0, 76, 123), (100, 109, 124)


def cargar(nombre, ancho):
    im = Image.open(AQUI / nombre).convert("RGB")
    alto = round(im.height * ancho / im.width)
    return im.resize((ancho, alto), Image.LANCZOS)


def flecha(d, x1, y, x2, texto, f):
    d.line((x1, y, x2 - 14, y), fill=PRIMARY, width=5)
    d.polygon([(x2, y), (x2 - 18, y - 11), (x2 - 18, y + 11)], fill=PRIMARY)
    tw = d.textlength(texto, font=f)
    d.text(((x1 + x2) / 2 - tw / 2, y - 34), texto, font=f, fill=NAVY)


def main():
    esc_a = cargar("prototipo_escritorio_listado.png", 900)
    esc_b = cargar("prototipo_escritorio_carga_error.png", 900)
    mov_a = cargar("prototipo_movil_listado.png", 300)
    mov_b = cargar("prototipo_movil_carga_error.png", 300)
    margen, sep = 50, 250
    ancho = margen * 2 + esc_a.width * 2 + sep
    alto = 120 + esc_a.height + 110 + mov_a.height + 60
    lienzo = Image.new("RGB", (ancho, alto), "white")
    d = ImageDraw.Draw(lienzo)
    t, s, r = ImageFont.truetype(FUENTE, 34), ImageFont.truetype(FUENTE, 24), ImageFont.truetype(FUENTE_R, 22)
    d.text((margen, 30), "Prototipo · Carga de documentos: dos estados conectados (escritorio y móvil)", font=t, fill=NAVY)

    y1 = 120
    x_a, x_b = margen, margen + esc_a.width + sep
    d.text((x_a, y1 - 36), "Estado A · Listado de peticiones (escritorio 1440 px)", font=s, fill=NAVY)
    d.text((x_b, y1 - 36), "Estado B · Diálogo de carga con error (escritorio)", font=s, fill=NAVY)
    for im, x in ((esc_a, x_a), (esc_b, x_b)):
        lienzo.paste(im, (x, y1))
        d.rectangle((x - 1, y1 - 1, x + im.width, y1 + im.height), outline=(203, 213, 225), width=2)
    flecha(d, x_a + esc_a.width + 12, y1 + esc_a.height // 2, x_b - 12, "«Cargar documento»", r)

    y2 = y1 + esc_a.height + 110
    xm_a = margen + (esc_a.width - mov_a.width) // 2
    xm_b = x_b + (esc_b.width - mov_b.width) // 2
    d.text((xm_a - 60, y2 - 36), "Estado A · Listado (móvil 390 px)", font=s, fill=NAVY)
    d.text((xm_b - 90, y2 - 36), "Estado B · Hoja inferior con error (móvil)", font=s, fill=NAVY)
    for im, x in ((mov_a, xm_a), (mov_b, xm_b)):
        lienzo.paste(im, (x, y2))
        d.rectangle((x - 1, y2 - 1, x + im.width, y2 + im.height), outline=(203, 213, 225), width=2)
    flecha(d, xm_a + mov_a.width + 30, y2 + mov_a.height // 2, xm_b - 30, "«Cargar documento»", r)
    nota = "Escape o «Cancelar» devuelven al estado A. El error se muestra en la tarjeta del archivo y el envío queda deshabilitado."
    d.text((margen, alto - 46), nota, font=r, fill=GRIS)
    lienzo.save(AQUI / "prototipo_flujo.png", optimize=True)
    print(AQUI / "prototipo_flujo.png", lienzo.size)


if __name__ == "__main__":
    main()
