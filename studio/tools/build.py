#!/usr/bin/env python3
"""Construye studio/index.html.

Une la plantilla (src/index.src.html), los frames (src/frames.src.html) y el
contenido educativo de las diapositivas de ../clasica.html, para que el texto,
las actividades y el cuestionario sean exactamente los mismos en todas las
versiones de Figma Lab.

Uso (desde la carpeta studio/):  python3 tools/build.py
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
CLASSIC = (ROOT.parent / "clasica.html").read_text(encoding="utf-8")


def block(html, start_pattern, tag="div"):
    """Devuelve el bloque completo que empieza en start_pattern, equilibrando etiquetas."""
    m = re.search(start_pattern, html)
    if not m:
        raise SystemExit(f"No encontrado: {start_pattern}")
    i, depth = m.start(), 0
    tag_re = re.compile(rf"<(/?){tag}\b[^>]*>")
    for t in tag_re.finditer(html, i):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return html[i:t.end()]
    raise SystemExit("Bloque sin cerrar")


def slide_inner(slide_id):
    sec = block(CLASSIC, rf'<section class="slide[^"]*" data-id="{slide_id}"', "section")
    inner = sec[sec.index(">") + 1: sec.rindex("</section>")].strip()
    return inner.replace('src="assets/', 'src="../assets/')


# Retoques de contenido reutilizado para el editor (funciones nuevas)
PATCHES = {
    "interfaz-figma": [
        ('<button type="button" class="sim-tool" id="simReset"',
         '<button type="button" class="sim-tool" id="simUndo" title="Deshacer (Ctrl+Z)" aria-label="Deshacer" disabled><svg class="ic"><use href="#i-undo"/></svg></button>\n'
         '              <button type="button" class="sim-tool" id="simRedo" title="Rehacer (Ctrl+Shift+Z)" aria-label="Rehacer" disabled><svg class="ic"><use href="#i-redo"/></svg></button>\n'
         '              <button type="button" class="sim-tool" id="simReset"'),
        ('La interfaz de Figma, <span class="hl hl--blue">simplificada</span>', 'Un editor <span class="hl hl--blue">dentro</span> del editor'),
    ],
    "demo-componentes": [
        ('<div class="cmp-stage">', '<div class="cmp-stage">\n            <svg class="cmp-lines" id="cmpLines" aria-hidden="true"></svg>'),
    ],
    "demo-auto-layout": [
        ('<div class="field"><span>Alineación</span>',
         '<div class="field"><span>Ancho del contenedor</span>\n'
         '              <div class="seg" role="radiogroup" aria-label="Ancho del contenedor">\n'
         '                <button type="button" class="seg__opt is-active" data-alsize="hug" role="radio" aria-checked="true">Hug</button>\n'
         '                <button type="button" class="seg__opt" data-alsize="fixed" role="radio" aria-checked="false">Fijo</button>\n'
         '                <button type="button" class="seg__opt" data-alsize="fill" role="radio" aria-checked="false">Fill</button>\n'
         '              </div>\n            </div>\n'
         '            <label class="field"><span>Tamaño del contenido <output id="alItemOut">100 %</output></span><input type="range" id="alItem" min="70" max="150" value="100"></label>\n'
         '            <div class="field"><span>Alineación</span>'),
    ],
    "fuentes": [
        ('<button type="button" class="btn btn--ghost" data-goto="0"><svg class="ic"><use href="#i-home"/></svg>Volver a la portada</button>',
         '<button type="button" class="btn btn--ghost" data-goto="0"><svg class="ic"><use href="#i-home"/></svg>Volver a la portada</button>\n'
         '              <a class="btn btn--ghost" href="../"><svg class="ic"><use href="#i-monitor"/></svg>Versión póster</a>\n'
         '              <a class="btn btn--ghost" href="../clasica.html"><svg class="ic"><use href="#i-monitor"/></svg>Versión clásica</a>'),
    ],
}

EXTRA_ICONS = """    <symbol id="i-hand" viewBox="0 0 24 24"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11V4.5a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v8.5c0 3.6-2.6 6.5-6.2 6.5-2.2 0-3.6-.9-4.9-2.6L3.5 14.6a1.5 1.5 0 0 1 2.3-1.9L8 15"/></symbol>
    <symbol id="i-undo" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></symbol>
    <symbol id="i-redo" viewBox="0 0 24 24"><path d="M15 14l5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></symbol>
    <symbol id="i-up" viewBox="0 0 24 24"><path d="M6 15l6-6 6 6"/></symbol>
  </svg>"""


def main():
    sprite = block(CLASSIC, r'<svg class="sprite"', "svg")
    sprite = sprite[: sprite.rindex("</svg>")] + EXTRA_ICONS

    frames = (SRC / "frames.src.html").read_text(encoding="utf-8")
    frames = re.sub(r"<!-- Frames del proyecto\..*?-->\n", "", frames, flags=re.S)

    def fill(m):
        sid = m.group(1)
        html = slide_inner(sid)
        for old, new in PATCHES.get(sid, []):
            if old not in html:
                raise SystemExit(f"Parche no aplicable en {sid}: {old[:50]}")
            html = html.replace(old, new, 1)
        return html

    frames = re.sub(r"<!--SLIDE:([a-z0-9-]+)-->", fill, frames)
    proto = block(CLASSIC, r'<div class="phone__screen proto-screens" id="protoPhone">', "div")
    frames = frames.replace("<!--PROTO_SCREENS-->", proto.replace('src="assets/', 'src="../assets/'))

    page = (SRC / "index.src.html").read_text(encoding="utf-8")
    page = page.replace("<!--SPRITE-->", sprite).replace("<!--FRAMES-->", frames)
    (ROOT / "index.html").write_text(page, encoding="utf-8")

    ids = re.findall(r'\sid="([^"]+)"', page)
    dup = sorted({i for i in ids if ids.count(i) > 1})
    print(f"index.html generado · {len(re.findall(r'class=\"frame\"', page))} frames · {len(page)//1024} KB")
    if dup:
        raise SystemExit(f"IDs duplicados: {dup}")


if __name__ == "__main__":
    main()
