#!/usr/bin/env python3
"""Construye apple/index.html y apple/css/experiences.css.

- <!--SLIDE:id-->  → contenido de la diapositiva de ../clasica.html (mismos parches que Studio).
- <!--FRAME:id-->  → contenido de un frame nuevo de ../studio/src/frames.src.html.
- experiences.css → estilos de las experiencias nuevas, extraídos de ../studio/css/studio.css.

Uso (desde la carpeta apple/):  python3 tools/build.py
"""
import importlib.util
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STUDIO = ROOT.parent / "studio"

spec = importlib.util.spec_from_file_location("studio_build", STUDIO / "tools" / "build.py")
sb = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sb)


def slide(sid):
    html = sb.slide_inner(sid)
    for old, new in sb.PATCHES.get(sid, []):
        if sid == "fuentes":
            continue  # en esta versión no se enlaza a las demás
        html = html.replace(old, new, 1)
    return html


FRAMES_SRC = (STUDIO / "src" / "frames.src.html").read_text(encoding="utf-8")
PROTO = sb.block(sb.CLASSIC, r'<div class="phone__screen proto-screens" id="protoPhone">', "div").replace('src="assets/', 'src="../assets/')


def frame(fid):
    sec = sb.block(FRAMES_SRC, rf'<section class="frame" id="f-{fid}"', "section")
    content = sb.block(sec, r'<div class="frame__content[^"]*">', "div")
    inner = content[content.index(">") + 1: content.rindex("</div>")]
    return inner.replace("<!--PROTO_SCREENS-->", PROTO)


def experiences_css():
    css = (STUDIO / "css" / "studio.css").read_text(encoding="utf-8")
    a = css.index("/* 8. EXPERIENCIAS NUEVAS")
    b = css.index("/* 9. INTRO")
    c = css.index("/* Ajustes: el modo Prototype")
    body = css[a:b] + "\n" + css[c:]
    body = body.replace('url("../../assets/', 'url("../../assets/')
    return ("/* Estilos de las experiencias interactivas, extraídos de ../studio/css/studio.css\n"
            "   por tools/build.py. No editar aquí: edita studio.css y vuelve a construir. */\n:root { --ui-font: -apple-system, BlinkMacSystemFont, \"SF Pro Display\", \"Inter\", \"Helvetica Neue\", Arial, sans-serif; --ease-x: cubic-bezier(.77, 0, .18, 1); }\n" + body)


def main():
    sprite = sb.block(sb.CLASSIC, r'<svg class="sprite"', "svg")
    sprite = sprite[: sprite.rindex("</svg>")] + sb.EXTRA_ICONS
    page = (ROOT / "src" / "index.src.html").read_text(encoding="utf-8")
    page = page.replace("<!--SPRITE-->", sprite)
    page = re.sub(r"<!--SLIDE:([a-z0-9-]+)-->", lambda m: slide(m.group(1)), page)
    page = re.sub(r"<!--FRAME:([a-z0-9-]+)-->", lambda m: frame(m.group(1)), page)
    (ROOT / "index.html").write_text(page, encoding="utf-8")
    (ROOT / "css" / "experiences.css").write_text(experiences_css(), encoding="utf-8")
    ids = re.findall(r'\sid="([^"]+)"', page)
    dup = sorted({i for i in ids if ids.count(i) > 1})
    print(f"apple/index.html generado · {len(page)//1024} KB")
    if dup:
        raise SystemExit(f"IDs duplicados: {dup}")


if __name__ == "__main__":
    main()
