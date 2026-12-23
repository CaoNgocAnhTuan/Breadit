#!/usr/bin/env python3
"""Thesis figures: .drawio -> .svg -> .pdf (vector), with a check of the drawing.

The .drawio file in .docs/Thesis-Report/images/ is the only source that is edited (by hand, or in draw.io / diagrams.net).
This script reads it, writes the .svg and the .pdf next to it, and prints what is wrong with the drawing.

    python3 -m venv scripts/diagrams/.venv && scripts/diagrams/.venv/bin/pip install -r scripts/diagrams/requirements.txt
    DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib scripts/diagrams/.venv/bin/python scripts/diagrams/build.py [name ...]

With no name it builds every .drawio of the folder. `--out DIR` writes somewhere else, `--width CM` is the printed width
used for the text size (default 15.5, the text width of the thesis). Exit code 1 when a figure has an ERROR.

It knows the part of draw.io that the figures use, and stops on anything else, so a figure never looks different here
without a word: rectangles, ellipses, rhombi, cylinders, actors, notes, frames, final nodes, images (data URI SVG), text,
containers, and edges that are straight or go through the points written in the file. draw.io places the bends of an edge
with no points by itself; here such an edge is a straight line, so write the points.
"""
import argparse
import base64
import html
import math
import re
import sys
import urllib.parse
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / ".docs/Thesis-Report/images"
FONT_DIR = Path("/System/Library/Fonts/Supplemental")
FONT_FILES = {(0, 0): "Arial.ttf", (1, 0): "Arial Bold.ttf", (0, 1): "Arial Italic.ttf", (1, 1): "Arial Bold Italic.ttf"}
LINE_HEIGHT = 1.2
MIN_PT = 7.0  # the smallest text that is easy to read on paper
MARGIN = 3
SHAPES = {None, "cylinder3", "umlActor", "note", "umlFrame", "endState", "image", "line"}
ARROWS = {"none", "classic", "block", "open", "oval", "diamond", "diamondThin", "ERone", "ERmandOne", "ERmany", "ERoneToMany", "ERzeroToMany", "ERzeroToOne"}

_fonts = {}


def text_width(text, size, bold=False, italic=False):
    from PIL import ImageFont

    key = (int(bool(bold)), int(bool(italic)))
    if key not in _fonts:
        _fonts[key] = ImageFont.truetype(str(FONT_DIR / FONT_FILES[key]), 1000)
    return _fonts[key].getlength(text) * size / 1000


def parse_style(text):
    out = {}
    for part in (text or "").split(";"):
        if not part:
            continue
        key, sep, value = part.partition("=")
        out[key.strip()] = value.strip() if sep else True
    return out


def num(style, key, default):
    value = style.get(key)
    return default if value in (None, True, "") else float(value)


class Label(HTMLParser):
    """An HTML label as lines of runs: (text, size, bold, italic, colour)."""

    def __init__(self, size, bold, italic, colour):
        super().__init__(convert_charrefs=True)
        self.stack = [(size, bold, italic, colour)]
        self.lines = [[]]

    def handle_starttag(self, tag, attrs):
        size, bold, italic, colour = self.stack[-1]
        attrs = dict(attrs)
        if tag == "br":
            self.lines.append([])
            return
        if tag in ("div", "p") and self.lines[-1]:
            self.lines.append([])
        style = attrs.get("style", "")
        m = re.search(r"font-size:\s*([\d.]+)px", style)
        if m:
            size = float(m.group(1))
        m = re.search(r"(?<![-\w])color:\s*(#[0-9A-Fa-f]{6})", style)
        colour = attrs.get("color") or (m.group(1) if m else colour)
        self.stack.append((size, bold or tag in ("b", "strong"), italic or tag in ("i", "em"), colour))

    def handle_startendtag(self, tag, attrs):
        if tag == "br":
            self.lines.append([])

    def handle_endtag(self, tag):
        if tag != "br" and len(self.stack) > 1:
            self.stack.pop()

    def handle_data(self, data):
        data = re.sub(r"\s+", " ", data)
        if data:
            self.lines[-1].append((data, *self.stack[-1]))


def layout(value, style, max_width):
    """The lines of a label, wrapped at max_width (None: no wrap). Each line: (runs, width, height)."""
    bits = int(num(style, "fontStyle", 0))
    parser = Label(num(style, "fontSize", 12), bool(bits & 1), bool(bits & 2), style.get("fontColor", "#000000"))
    parser.feed(value if style.get("html") == "1" else html.escape(value).replace("\n", "<br>"))
    parser.close()  # without it, the text after a bare "&" near the end is lost
    out = []
    for runs in parser.lines:
        words = [(w, *r[1:]) for r in runs for w in re.findall(r"\S+\s*|\s+", r[0])]
        line, width = [], 0.0
        for w in words:
            bare = text_width(w[0].rstrip(), w[1], w[2], w[3])
            if max_width is not None and line and width + bare > max_width + 0.5:
                out.append(line)
                line, width = [], 0.0
            line.append(w)
            width += text_width(w[0], w[1], w[2], w[3])
        out.append(line)
    base = num(style, "fontSize", 12)
    result = []
    for line in out:
        if line:
            line[-1] = (line[-1][0].rstrip(), *line[-1][1:])
        result.append((line, sum(text_width(w[0], w[1], w[2], w[3]) for w in line), LINE_HEIGHT * max([w[1] for w in line] or [base])))
    return result


class Cell:
    def __init__(self, el, value, cell_id):
        self.id = cell_id
        self.value = (value or "").strip()
        self.style = parse_style(el.get("style"))
        self.vertex = el.get("vertex") == "1"
        self.edge = el.get("edge") == "1"
        self.parent = el.get("parent")
        self.source, self.target = el.get("source"), el.get("target")
        geo = el.find("mxGeometry")
        g = geo.attrib if geo is not None else {}
        self.rx, self.ry = float(g.get("x", 0)), float(g.get("y", 0))
        self.x, self.y = self.rx, self.ry
        self.w, self.h = float(g.get("width", 0)), float(g.get("height", 0))
        self.points, self.ends, self.offset = [], {}, (0.0, 0.0)
        if geo is not None:
            array = geo.find("Array[@as='points']")
            if array is not None:
                self.points = [(float(p.get("x", 0)), float(p.get("y", 0))) for p in array.findall("mxPoint")]
            for p in geo.findall("mxPoint"):
                xy = (float(p.get("x", 0)), float(p.get("y", 0)))
                if p.get("as") == "offset":
                    self.offset = xy
                else:
                    self.ends[p.get("as")] = xy

    @property
    def shape(self):
        shape = self.style.get("shape")
        return "image" if self.style.get("image") else shape

    def kind(self):
        if self.shape in ("umlActor", "image", "cylinder3", "note", "umlFrame", "endState", "line"):
            return self.shape
        for name in ("ellipse", "rhombus", "text"):
            if name in self.style:
                return name
        return "rect"


def load(path):
    root = ET.parse(path).getroot()
    model = root.find(".//mxGraphModel")
    if model is None:
        raise ValueError(f"{path.name}: no <mxGraphModel> (a compressed .drawio? save it with compression off)")
    cells = {}
    for el in model.find("root"):
        inner = el if el.tag == "mxCell" else el.find("mxCell")
        cell = Cell(inner, el.get("value") if el.tag == "mxCell" else el.get("label"), el.get("id"))
        cells[cell.id] = cell
    order = list(cells.values())

    def origin(cell):
        parent = cells.get(cell.parent)
        if parent is None or not parent.vertex:
            return 0.0, 0.0
        px, py = origin(parent)
        return px + parent.rx, py + parent.ry

    for cell in order:
        ox, oy = origin(cell)
        cell.x, cell.y = cell.rx + ox, cell.ry + oy
        cell.points = [(x + ox, y + oy) for x, y in cell.points]
        cell.ends = {k: (x + ox, y + oy) for k, (x, y) in cell.ends.items()}
        if cell.vertex or cell.edge:
            if cell.shape not in SHAPES:
                raise ValueError(f"{path.name}: cell {cell.id}: shape {cell.shape} is not supported")
            for key in ("startArrow", "endArrow"):
                if cell.style.get(key, "none") not in ARROWS:
                    raise ValueError(f"{path.name}: cell {cell.id}: {key} {cell.style[key]} is not supported")
    return cells


def border(cell, toward):
    """The point where the line from the centre of a cell to `toward` leaves the cell."""
    cx, cy = cell.x + cell.w / 2, cell.y + cell.h / 2
    dx, dy = toward[0] - cx, toward[1] - cy
    if not dx and not dy:
        return cx, cy
    kind = cell.kind()
    if kind in ("ellipse", "endState"):
        t = 1 / math.hypot(dx / (cell.w / 2), dy / (cell.h / 2))
    elif kind == "rhombus":
        t = 1 / (abs(dx) / (cell.w / 2) + abs(dy) / (cell.h / 2))
    else:
        t = min((cell.w / 2) / abs(dx) if dx else math.inf, (cell.h / 2) / abs(dy) if dy else math.inf)
    return cx + dx * t, cy + dy * t


def route(edge, cells):
    """The points of an edge, from the source to the target."""
    src, dst = cells.get(edge.source), cells.get(edge.target)

    def fixed(cell, name):
        if cell is None:
            return edge.ends.get("sourcePoint" if name == "exit" else "targetPoint")
        if f"{name}X" in edge.style:
            return cell.x + cell.w * num(edge.style, f"{name}X", 0.5), cell.y + cell.h * num(edge.style, f"{name}Y", 0.5)
        return None

    def centre(cell):
        return cell.x + cell.w / 2, cell.y + cell.h / 2

    start, end = fixed(src, "exit"), fixed(dst, "entry")
    if (src is None and start is None) or (dst is None and end is None):
        raise ValueError(f"edge {edge.id} has no source or no target")
    mid = edge.points
    if start is None:
        start = border(src, mid[0] if mid else (end or centre(dst)))
    if end is None:
        end = border(dst, mid[-1] if mid else start)
    return [start, *mid, end]


def along(points, t):
    """The point at the share t (0 to 1) of the length of a line."""
    lengths = [math.dist(a, b) for a, b in zip(points, points[1:])]
    left = sum(lengths) * t
    for (a, b), d in zip(zip(points, points[1:]), lengths):
        if left <= d and d:
            return a[0] + (b[0] - a[0]) * left / d, a[1] + (b[1] - a[1]) * left / d
        left -= d
    return points[-1]


def f(v):
    return f"{v:.2f}".rstrip("0").rstrip(".")


def pts(points):
    return " ".join(f"{f(x)},{f(y)}" for x, y in points)


def paint(style, fill="#ffffff", stroke="#000000"):
    fill, stroke = style.get("fillColor", fill), style.get("strokeColor", stroke)
    out = f'fill="{fill}" stroke="{stroke}" stroke-width="{f(num(style, "strokeWidth", 1))}"'
    if style.get("dashed") == "1":
        width = num(style, "strokeWidth", 1)
        dashes = [float(v) * width for v in str(style.get("dashPattern", "4 3")).split()]
        out += f' stroke-dasharray="{" ".join(f(v) for v in dashes)}"'
    if "opacity" in style:
        out += f' opacity="{f(num(style, "opacity", 100) / 100)}"'
    return out


def rounded(points, radius):
    """An SVG path through the points, with round corners."""
    d = [f"M {f(points[0][0])} {f(points[0][1])}"]
    for a, b, c in zip(points, points[1:], points[2:]):
        r = min(radius, math.dist(a, b) / 2, math.dist(b, c) / 2)
        if r < 0.5:
            d.append(f"L {f(b[0])} {f(b[1])}")
            continue
        p = [b[i] + (a[i] - b[i]) * r / math.dist(a, b) for i in (0, 1)]
        q = [b[i] + (c[i] - b[i]) * r / math.dist(b, c) for i in (0, 1)]
        d.append(f"L {f(p[0])} {f(p[1])} Q {f(b[0])} {f(b[1])} {f(q[0])} {f(q[1])}")
    d.append(f"L {f(points[-1][0])} {f(points[-1][1])}")
    return " ".join(d)


def arrow(name, tip, back, style, which, colour, width):
    """An arrow head at `tip` that comes from `back`. Returns the SVG and how much shorter the line gets."""
    if name == "none":
        return "", 0
    size = num(style, f"{which}Size", 6)
    full = str(style.get(f"{which}Fill", "1")) == "1"
    d = math.dist(tip, back) or 1
    ux, uy = (back[0] - tip[0]) / d, (back[1] - tip[1]) / d

    def at(along_line, side):
        return tip[0] + ux * along_line - uy * side, tip[1] + uy * along_line + ux * side

    line = f'fill="none" stroke="{colour}" stroke-width="{f(width)}"'
    solid = f'fill="{colour if full else "#ffffff"}" stroke="{colour}" stroke-width="{f(width)}" stroke-linejoin="round"'
    if name in ("classic", "block"):
        length, half = size * 1.25, size * 0.55
        shape = [at(0, 0), at(length, half), at(length * (0.75 if name == "classic" else 1), 0), at(length, -half)]
        return f'<polygon points="{pts(shape)}" {solid}/>', length * 0.75
    if name == "open":
        return f'<polyline points="{pts([at(size * 1.2, size * 0.6), at(0, 0), at(size * 1.2, -size * 0.6)])}" {line}/>', 0
    if name == "oval":
        c = at(size / 2, 0)
        return f'<circle cx="{f(c[0])}" cy="{f(c[1])}" r="{f(size / 2)}" {solid}/>', size
    if name in ("diamond", "diamondThin"):
        half = size * (0.35 if name == "diamondThin" else 0.55)
        return f'<polygon points="{pts([at(0, 0), at(size, half), at(size * 2, 0), at(size, -half)])}" {solid}/>', size * 2
    foot = f'<path d="M {" ".join(map(f, at(0, size * 0.6)))} L {" ".join(map(f, at(size, 0)))} L {" ".join(map(f, at(0, -size * 0.6)))}" {line}/>'

    def bar(dist):
        return f'<polyline points="{pts([at(dist, size * 0.6), at(dist, -size * 0.6)])}" {line}/>'

    def ring(dist):
        c = at(dist, 0)
        return f'<circle cx="{f(c[0])}" cy="{f(c[1])}" r="{f(size * 0.4)}" fill="#ffffff" stroke="{colour}" stroke-width="{f(width)}"/>'

    parts = {
        "ERone": bar(size * 0.7),
        "ERmandOne": bar(size * 0.6) + bar(size * 1.1),
        "ERmany": foot,
        "ERoneToMany": foot + bar(size * 1.3),
        "ERzeroToMany": foot + ring(size * 1.4),
        "ERzeroToOne": bar(size * 0.6) + ring(size * 1.4),
    }
    return parts[name], 0


def draw_text(lines, x, y, align, width):
    out = []
    for runs, line_width, height in lines:
        left = {"left": x, "center": x + (width - line_width) / 2, "right": x + width - line_width}[align]
        size = max([r[1] for r in runs] or [0])
        base = y + height / 2 + size * 0.355
        for text, run_size, bold, italic, colour in runs:
            weight = ' font-weight="bold"' if bold else ""
            slant = ' font-style="italic"' if italic else ""
            out.append(
                f'<text x="{f(left)}" y="{f(base)}" font-size="{f(run_size)}"{weight}{slant} fill="{colour}" xml:space="preserve">{html.escape(text)}</text>'
            )
            left += text_width(text, run_size, bold, italic)
        y += height
    return "".join(out)


def icon(cell):
    data = cell.style["image"]
    head, _, body = data.partition(",")
    if not head.startswith("data:image/svg+xml"):
        raise ValueError(f"cell {cell.id}: only an SVG data URI is supported as an image")
    raw = urllib.parse.unquote(body) if body.lstrip().startswith(("%3C", "<")) else base64.b64decode(body).decode("utf8")
    raw = re.sub(r"<\?xml.*?\?>|<!--.*?-->|<title>.*?</title>", "", raw, flags=re.S).strip()
    return re.sub(r"<svg\b([^>]*)>", lambda m: "<svg" + re.sub(r'\s(?:width|height|x|y|class|role)="[^"]*"', "", m.group(1)) + f' x="{f(cell.x)}" y="{f(cell.y)}" width="{f(cell.w)}" height="{f(cell.h)}">', raw, count=1, flags=re.S)


def draw_vertex(cell):
    """The SVG of a vertex, and the box and the lines of its label (None when it has no label)."""
    s, x, y, w, h = cell.style, cell.x, cell.y, cell.w, cell.h
    kind, out = cell.kind(), []
    if kind == "rect":
        arc = 0.0
        if s.get("rounded") == "1":
            arc = min(num(s, "arcSize", 15) / 2 if s.get("absoluteArcSize") == "1" else min(w, h) * num(s, "arcSize", 15) / 100, min(w, h) / 2)
        out.append(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" rx="{f(arc)}" {paint(s)}/>')
    elif kind == "ellipse":
        out.append(f'<ellipse cx="{f(x + w / 2)}" cy="{f(y + h / 2)}" rx="{f(w / 2)}" ry="{f(h / 2)}" {paint(s)}/>')
    elif kind == "endState":
        stroke = s.get("strokeColor", "#000000")
        out.append(f'<circle cx="{f(x + w / 2)}" cy="{f(y + h / 2)}" r="{f(w / 2)}" fill="#ffffff" stroke="{stroke}"/>')
        out.append(f'<circle cx="{f(x + w / 2)}" cy="{f(y + h / 2)}" r="{f(w / 2 - 3)}" fill="{s.get("fillColor", "#000000")}"/>')
    elif kind == "rhombus":
        out.append(f'<polygon points="{pts([(x + w / 2, y), (x + w, y + h / 2), (x + w / 2, y + h), (x, y + h / 2)])}" {paint(s)}/>')
    elif kind == "cylinder3":
        c = num(s, "size", 15)
        d = f"M {f(x)} {f(y + c)} A {f(w / 2)} {f(c)} 0 0 1 {f(x + w)} {f(y + c)} L {f(x + w)} {f(y + h - c)} A {f(w / 2)} {f(c)} 0 0 1 {f(x)} {f(y + h - c)} Z"
        out.append(f'<path d="{d}" {paint(s)}/>')
        out.append(f'<path d="M {f(x)} {f(y + c)} A {f(w / 2)} {f(c)} 0 0 0 {f(x + w)} {f(y + c)}" {paint({**s, "fillColor": "none"})}/>')
    elif kind == "umlActor":
        line = paint({**s, "fillColor": "none"})
        out.append(f'<ellipse cx="{f(x + w / 2)}" cy="{f(y + h / 8)}" rx="{f(w / 4)}" ry="{f(h / 8)}" {paint(s)}/>')
        out.append(f'<path d="M {f(x + w / 2)} {f(y + h / 4)} V {f(y + h * 2 / 3)} M {f(x)} {f(y + h / 3)} H {f(x + w)} M {f(x)} {f(y + h)} L {f(x + w / 2)} {f(y + h * 2 / 3)} L {f(x + w)} {f(y + h)}" {line}/>')
    elif kind == "note":
        c = num(s, "size", 10)
        out.append(f'<path d="M {f(x)} {f(y)} H {f(x + w - c)} L {f(x + w)} {f(y + c)} V {f(y + h)} H {f(x)} Z M {f(x + w - c)} {f(y)} V {f(y + c)} H {f(x + w)}" {paint(s)}/>')
    elif kind == "umlFrame":
        fw, fh = num(s, "width", 60), num(s, "height", 18)
        out.append(f'<rect x="{f(x)}" y="{f(y)}" width="{f(w)}" height="{f(h)}" {paint({**s, "fillColor": "none"})}/>')
        out.append(f'<path d="M {f(x)} {f(y)} H {f(x + fw)} V {f(y + fh * 0.6)} L {f(x + fw - fh * 0.4)} {f(y + fh)} H {f(x)} Z" {paint(s)}/>')
    elif kind == "line":
        out.append(f'<path d="M {f(x)} {f(y + h / 2)} H {f(x + w)}" {paint({**s, "fillColor": "none"})}/>')
    elif kind == "image":
        out.append(icon(cell))
    if not cell.value:
        return "".join(out), None

    pad = num(s, "spacing", 2)
    left, right = pad + num(s, "spacingLeft", 0), pad + num(s, "spacingRight", 0)
    top, bottom = pad + num(s, "spacingTop", 0), pad + num(s, "spacingBottom", 0)
    bx, by, bw, bh = x, y, w, h
    if kind == "umlFrame":
        bw, bh = num(s, "width", 60), num(s, "height", 18)
    elif kind == "cylinder3":
        by, bh = y + num(s, "size", 15), h - num(s, "size", 15)
    below = s.get("verticalLabelPosition") == "bottom"
    lines = layout(cell.value, s, bw - left - right if s.get("whiteSpace") == "wrap" and not below else None)
    height = sum(l[2] for l in lines)
    widest = max(l[1] for l in lines)
    if below:
        ty = y + h + top
    else:
        valign = s.get("verticalAlign", "middle")
        ty = {"top": by + top, "middle": by + top + (bh - top - bottom - height) / 2, "bottom": by + bh - bottom - height}[valign]
    align = s.get("align", "left" if kind == "text" else "center")
    out.append(draw_text(lines, bx + left, ty, align, bw - left - right))
    inner = bw - left - right
    tx = {"left": bx + left, "center": bx + left + (inner - widest) / 2, "right": bx + left + inner - widest}[align]
    return "".join(out), {"box": (tx, ty, widest, height), "lines": lines, "room": None if below or kind == "umlActor" else (bx, by, bw, bh)}


def draw_edge(edge, cells):
    s, points = edge.style, route(edge, cells)
    colour, width = s.get("strokeColor", "#000000"), num(s, "strokeWidth", 1)
    line, heads = list(points), []
    for which, tip, back in (("start", 0, 1), ("end", -1, -2)):
        head, cut = arrow(s.get(f"{which}Arrow", "none" if which == "start" else "classic"), points[tip], points[back], s, which, colour, width)
        heads.append(head)
        d = math.dist(points[tip], points[back])
        if cut and d > cut:
            line[tip] = tuple(points[tip][i] + (points[back][i] - points[tip][i]) * cut / d for i in (0, 1))
    radius = num(s, "arcSize", 20) / 2 if s.get("rounded") == "1" else 0
    out = f'<path d="{rounded(line, radius)}" {paint({**s, "fillColor": "none"})}/>' + "".join(heads)
    if not edge.value:
        return out, "", points, None
    lines = layout(edge.value, {"fontSize": "11", **s}, None)
    w, h = max(l[1] for l in lines), sum(l[2] for l in lines)
    cx, cy = along(points, (edge.rx + 1) / 2)
    cx, cy = cx + edge.offset[0], cy + edge.offset[1] + edge.ry
    x = {"center": cx - w / 2, "left": cx, "right": cx - w}[s.get("align", "center")]
    y = {"middle": cy - h / 2, "bottom": cy - h, "top": cy}[s.get("verticalAlign", "middle")]
    back = s.get("labelBackgroundColor", "none")
    label = f'<rect x="{f(x - 2)}" y="{f(y)}" width="{f(w + 4)}" height="{f(h)}" fill="{back}"/>' if back != "none" else ""
    return out, label + draw_text(lines, x, y, "center", w), points, {"box": (x, y, w, h), "lines": lines, "room": None}


def cross(a, b, c, d):
    """True when the segments ab and cd cross at a point inside both."""

    def side(p, q, r):
        v = (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])
        return 0 if abs(v) < 1e-6 else math.copysign(1, v)

    return side(a, b, c) * side(a, b, d) < 0 and side(c, d, a) * side(c, d, b) < 0


def hits(a, b, box, inset=2):
    """True when the segment ab goes through the box (x, y, w, h)."""
    x, y, w, h = box[0] + inset, box[1] + inset, box[2] - 2 * inset, box[3] - 2 * inset
    if w <= 0 or h <= 0:
        return False
    t0, t1 = 0.0, 1.0
    for p, d, low, high in ((a[0], b[0] - a[0], x, x + w), (a[1], b[1] - a[1], y, y + h)):
        if abs(d) < 1e-9:
            if p <= low or p >= high:
                return False
            continue
        u, v = (low - p) / d, (high - p) / d
        t0, t1 = max(t0, min(u, v)), min(t1, max(u, v))
    return t1 - t0 > 1e-6


def over(p, q, inset=1):
    return p[0] + inset < q[0] + q[2] - inset and q[0] + inset < p[0] + p[2] - inset and p[1] + inset < q[1] + q[3] - inset and q[1] + inset < p[1] + p[3] - inset


def short(cell):
    return re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", html.unescape(cell.value))).strip()[:40] or cell.id


def render(path, print_cm=15.5):
    """The SVG text of a .drawio file and the problems of the drawing: [(level, message)]."""
    cells = load(path)
    problems, vertices, edges, texts, boxes = [], [], [], [], []
    for cell in cells.values():
        if cell.vertex:
            svg, label = draw_vertex(cell)
            vertices.append((cell, svg))
            boxes.append((cell.x, cell.y, cell.w, cell.h))
            if label:
                texts.append((cell, label))
                boxes.append(label["box"])
        elif cell.edge:
            line, text, points, label = draw_edge(cell, cells)
            edges.append((cell, line, text, points))
            boxes.extend((x, y, 0, 0) for x, y in points)
            if label:
                texts.append((cell, label))
                boxes.append(label["box"])
    if not boxes:
        raise ValueError(f"{path.name}: the drawing is empty")
    x0, y0 = min(b[0] for b in boxes) - MARGIN, min(b[1] for b in boxes) - MARGIN
    x1, y1 = max(b[0] + b[2] for b in boxes) + MARGIN, max(b[1] + b[3] for b in boxes) + MARGIN
    w, h = x1 - x0, y1 - y0

    # the checks
    parents = {c.parent for c in cells.values() if c.vertex}
    solid = [c for c, _ in vertices if c.id not in parents and c.style.get("container") != "1" and c.kind() not in ("text", "umlFrame", "line", "image") and c.style.get("fillColor") != "none"]
    for cell, label in texts:
        room, box = label["room"], label["box"]
        if room and cell.kind() != "text" and (box[2] > room[2] + 0.5 or box[3] > room[3] + 0.5):
            problems.append(("ERROR", f'text does not fit in its shape: "{short(cell)}" ({box[2]:.0f}x{box[3]:.0f} in {room[2]:.0f}x{room[3]:.0f})'))
        if cell.edge:
            for other in solid:
                if over(box, (other.x, other.y, other.w, other.h)):
                    problems.append(("ERROR", f'the label "{short(cell)}" covers "{short(other)}"'))
    for i, (a, la) in enumerate(texts):
        for b, lb in texts[i + 1 :]:
            if over(la["box"], lb["box"], 0.5):
                problems.append(("ERROR", f'two texts overlap: "{short(a)}" and "{short(b)}"'))
    for i, a in enumerate(solid):
        for b in solid[i + 1 :]:
            if over((a.x, a.y, a.w, a.h), (b.x, b.y, b.w, b.h)) and "allowOverlap" not in a.style and "allowOverlap" not in b.style:
                problems.append(("ERROR", f'two shapes overlap: "{short(a)}" and "{short(b)}"'))
    for edge, _, _, points in edges:
        for other in solid:
            if other.id in (edge.source, edge.target) or "allowOverlap" in other.style:
                continue
            if any(hits(p, q, (other.x, other.y, other.w, other.h)) for p, q in zip(points, points[1:])):
                problems.append(("ERROR", f'the line "{short(edge)}" ({edge.source} to {edge.target}) goes through "{short(other)}"'))
        for cell, label in texts:
            if cell is not edge and any(hits(p, q, label["box"], 1) for p, q in zip(points, points[1:])):
                if cell.edge and cell.style.get("labelBackgroundColor", "none") != "none":
                    problems.append(("WARN", f'the line {edge.id} runs under the label "{short(cell)}"'))
                elif cell.id not in (edge.source, edge.target):
                    problems.append(("ERROR", f'the line {edge.id} runs through the text "{short(cell)}"'))
    for i, (a, _, _, pa) in enumerate(edges):
        for b, _, _, pb in edges[i + 1 :]:
            if any(cross(p, q, r, t) for p, q in zip(pa, pa[1:]) for r, t in zip(pb, pb[1:])):
                problems.append(("WARN", f"the lines {a.id} and {b.id} cross"))
    sizes = [run[1] for _, label in texts for line in label["lines"] for run in line[0]]
    pt = min(sizes) * print_cm / 2.54 * 72 / w if sizes else MIN_PT
    if pt < MIN_PT:
        problems.append(("ERROR", f"the smallest text is {pt:.1f} pt at {print_cm} cm, below {MIN_PT:.0f} pt"))
    info = f"{w:.0f} x {h:.0f} px, ratio {w / h:.2f}; at {print_cm} cm wide: {print_cm * h / w:.1f} cm high, smallest text {pt:.1f} pt"

    body = [svg for _, svg in vertices] + [line for _, line, _, _ in edges] + [text for _, _, text, _ in edges]
    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{f(w)}" height="{f(h)}" viewBox="{f(x0)} {f(y0)} {f(w)} {f(h)}" '
        f'font-family="Arial, Helvetica, sans-serif">\n' + "\n".join(p for p in body if p) + "\n</svg>\n"
    )
    return svg, problems, info


def main():
    ap = argparse.ArgumentParser(description="Turn the .drawio figures of the thesis into SVG and PDF.")
    ap.add_argument("names", nargs="*", help="figure names, with or without .drawio (default: all)")
    ap.add_argument("--out", type=Path, help="write the files here (default: next to the .drawio)")
    ap.add_argument("--width", type=float, default=15.5, help="printed width in cm (default 15.5)")
    args = ap.parse_args()
    import cairosvg

    files = [Path(n) if Path(n).exists() else IMAGES / f"{n.removesuffix('.drawio')}.drawio" for n in args.names] or sorted(IMAGES.glob("*.drawio"))
    failed = False
    for path in files:
        svg, problems, info = render(path, args.width)
        out = args.out or path.parent
        out.mkdir(parents=True, exist_ok=True)
        (out / f"{path.stem}.svg").write_text(svg, encoding="utf8")
        cairosvg.svg2pdf(bytestring=svg.encode("utf8"), write_to=str(out / f"{path.stem}.pdf"))
        print(f"{path.stem}: {info}")
        for level, message in problems:
            print(f"  {level} {message}")
        failed |= any(level == "ERROR" for level, _ in problems)
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
