#!/usr/bin/env python3
"""
Prepare amp source documents (scanned or vector PDFs, JPG/PNG) for transcription.

This does the mechanical work up front, with no AI and no Claude usage, so that
the transcriber only has to read and decide:

  * renders every page at 100 dpi (page-N.png) plus a copy with a coordinate grid
    in inches (grid-page-N.png), the units ValveLab layouts use;
  * extracts text with positions: exact text from vector PDFs, OCR (RapidOCR)
    from scans. OCR on hand-lettered schematics is incomplete and often wrong,
    so treat it as hints, never as values;
  * guesses what each page is (schematic, layout, parts list, text, photo);
  * finds duplicate documents (same scan) and related ones (redraws/variants of
    the same circuit) so each circuit is transcribed once;
  * writes summary.md per document and an index of the whole collection.

Usage (Windows PowerShell, macOS or Linux):

    python prep_sources.py SOURCE_DIR OUT_DIR [--only TEXT] [--workers N] [--no-ocr]

    SOURCE_DIR  folder with the documents (searched recursively)
    OUT_DIR     where results go (one folder per document, plus index.md/json)
    --only      only documents whose path contains TEXT (e.g. "Harvard")
    --workers   parallel processes (default: CPU count - 1)
    --no-ocr    skip OCR (much faster; vector-PDF text is still extracted)
    --force     redo documents that were already processed

Re-running skips documents that haven't changed, so it can be stopped and resumed.
See README.md next to this file for setup.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pymupdf
from PIL import Image, ImageDraw, ImageFont

VERSION = 1
VIEW_DPI = 100  # rendered pages: 1 px = 0.01 in, matching ValveLab's layout coordinates
OCR_DPI = 300
OCR_TILE = 1000  # px; RapidOCR shrinks big images, so OCR tiles instead of whole pages
OCR_OVERLAP = 200
DOC_EXT = {".pdf", ".jpg", ".jpeg", ".png", ".tif", ".tiff"}

# ---------------------------------------------------------------------------
# Patterns for things worth pointing out to a transcriber
# ---------------------------------------------------------------------------
TUBE_RE = re.compile(
    r"\b(\d{1,2}[A-Z]{1,3}\d{1,2}[A-Z]{0,3}|E[CLFZ]{1,2}\d{2,3}|GZ3\d|KT\d{2,3}|EZ8\d|EF86|ECC8\d)\b"
)
# Common OCR slips in tube names ("12AXT" for 12AX7, "SY3GT" for 5Y3GT, ...)
TUBE_FIX = [(re.compile(r"^SY3"), "5Y3"), (re.compile(r"^(\d+[A-Z]+)T$"), r"\g<1>7"), (re.compile(r"O"), "0")]
VALUE_RE = re.compile(
    r"(?<![\w.])(\.?\d+(?:\.\d+)?\s?(?:K|M|MEG|MFD|MF|UF|µF|PF|MMF|V|W|Ω|OHMS?)\b|\.\d{2,3}\b)", re.I
)
TITLE_WORDS = {
    "layout": re.compile(r"\bLAY\s?OUT\b", re.I),
    "schematic": re.compile(r"\bSCHEM", re.I),
    "parts": re.compile(r"\bPARTS?\s+LIST\b|\bPART\s+NO\b|\bCATALOG\b", re.I),
}


@dataclass
class TextItem:
    x: float  # inches from the page's left edge (center of the text)
    y: float  # inches from the top
    text: str
    conf: float  # 1.0 for vector text


# ---------------------------------------------------------------------------
# Rendering and text extraction
# ---------------------------------------------------------------------------
def open_pages(path: Path):
    """Yield (page_index, pymupdf.Page) for PDFs and images alike."""
    doc = pymupdf.open(path)
    if not doc.is_pdf:  # images: convert to a one-page PDF so everything below is uniform
        pdf = pymupdf.open("pdf", doc.convert_to_pdf())
        doc.close()
        doc = pdf
    try:
        for i, page in enumerate(doc):
            yield i, page
    finally:
        doc.close()


def render(page, dpi: int, gray=True) -> Image.Image:
    pix = page.get_pixmap(dpi=dpi, colorspace=pymupdf.csGRAY if gray else pymupdf.csRGB)
    mode = "L" if gray else "RGB"
    return Image.frombytes(mode, (pix.width, pix.height), pix.samples)


def grid_overlay(img: Image.Image, dpi: int) -> Image.Image:
    """Copy of the page with a grid every 0.5 in, labelled every inch (same as scripts/grid.py)."""
    out = img.convert("RGB")
    d = ImageDraw.Draw(out)
    try:
        font = ImageFont.load_default(size=11)
    except TypeError:  # Pillow < 10.1
        font = ImageFont.load_default()
    w, h = out.size
    step = dpi / 2
    i = 0
    while i * step < max(w, h):
        p = round(i * step)
        major = i % 2 == 0
        col = (220, 0, 0) if major else (120, 140, 255)
        if p < w:
            d.line([(p, 0), (p, h)], fill=col, width=1)
            if major and p:
                d.text((p + 2, 1), str(i // 2), fill=(220, 0, 0), font=font)
        if p < h:
            d.line([(0, p), (w, p)], fill=col, width=1)
            if major and p:
                d.text((1, p + 1), str(i // 2), fill=(220, 0, 0), font=font)
        i += 1
    return out


def vector_text(page) -> list[TextItem]:
    """Exact words from a PDF's text layer (vector drawings and some OCR'd scans)."""
    items = []
    for x0, y0, x1, y1, word, *_ in page.get_text("words"):
        items.append(TextItem(round((x0 + x1) / 144, 2), round((y0 + y1) / 144, 2), word, 1.0))
    return items


_ocr_engine = None


def ocr_engine():
    global _ocr_engine
    if _ocr_engine is None:
        from rapidocr_onnxruntime import RapidOCR

        _ocr_engine = RapidOCR()
    return _ocr_engine


def ocr_page(page) -> list[TextItem]:
    img = np.asarray(render(page, OCR_DPI))
    h, w = img.shape
    eng = ocr_engine()
    seen: dict[tuple[str, int, int], TextItem] = {}
    step = OCR_TILE - OCR_OVERLAP
    for y in range(0, max(h - OCR_OVERLAP, 1), step):
        for x in range(0, max(w - OCR_OVERLAP, 1), step):
            tile = img[y : y + OCR_TILE, x : x + OCR_TILE]
            if tile.size == 0 or tile.min() > 200:  # blank paper
                continue
            res, _ = eng(np.stack([tile] * 3, -1), box_thresh=0.3, unclip_ratio=1.8, text_score=0.3)
            for box, text, conf in res or []:
                text = text.strip()
                if not text:
                    continue
                cx = (box[0][0] + box[2][0]) / 2 + x
                cy = (box[0][1] + box[2][1]) / 2 + y
                key = (text, round(cx / 40), round(cy / 40))  # same text in overlapping tiles
                item = TextItem(round(cx / OCR_DPI, 2), round(cy / OCR_DPI, 2), text, round(float(conf), 2))
                if key not in seen or seen[key].conf < item.conf:
                    seen[key] = item
    return sorted(seen.values(), key=lambda t: (round(t.y * 2), t.x))


def phash(img: Image.Image, size=16) -> str:
    """Perceptual hash (DCT) of a page, for finding duplicate scans."""
    import imagehash

    return str(imagehash.phash(img, hash_size=size))


# ---------------------------------------------------------------------------
# Page classification (heuristic, no AI)
# ---------------------------------------------------------------------------
def normalize_tube(t: str) -> str:
    t = t.upper()
    for pat, rep in TUBE_FIX:
        if pat.pattern == "O":
            # only fix O→0 in the leading digits ("6L6" vs "0Z4" are both real)
            t = re.sub(r"^(\d*)O", r"\g<1>0", t)
        else:
            t = pat.sub(rep, t)
    return t


def classify(items: list[TextItem], img: Image.Image, is_vector: bool) -> tuple[str, list[str], list[str]]:
    text = " ".join(i.text for i in items)
    tubes = sorted({normalize_tube(m) for m in TUBE_RE.findall(text.upper())})
    values = [m.strip() for m in VALUE_RE.findall(text)]
    words = len(text.split())
    long_lines = sum(1 for i in items if len(i.text.split()) >= 5)
    a = np.asarray(img.convert("L").resize((200, 200)))
    midtones = float(((a > 60) & (a < 195)).mean())  # photos are mostly midtones, drawings aren't

    if TITLE_WORDS["layout"].search(text):
        kind = "layout"
    elif TITLE_WORDS["schematic"].search(text):
        kind = "schematic"
    elif TITLE_WORDS["parts"].search(text) or (long_lines > 15 and len(values) > 20):
        kind = "parts list"
    elif long_lines > 12 and long_lines * 5 > words * 0.4:
        kind = "text"
    elif midtones > 0.45 and words < 15:
        kind = "photo"
    elif tubes or len(values) >= 3:
        kind = "schematic or layout"
    else:
        kind = "unknown (look at it)"
    return kind, tubes, values


# ---------------------------------------------------------------------------
# One document
# ---------------------------------------------------------------------------
def out_dir_for(src_root: Path, out_root: Path, path: Path) -> Path:
    rel = path.relative_to(src_root)
    return out_root / rel.parent / rel.name.replace(" ", "_")


def process(path: Path, src_root: Path, out_root: Path, do_ocr: bool, force: bool) -> dict:
    out = out_dir_for(src_root, out_root, path)
    meta_path = out / "meta.json"
    stat = path.stat()
    stamp = {"size": stat.st_size, "mtime": int(stat.st_mtime), "ocr": do_ocr, "version": VERSION}
    if not force and meta_path.exists():
        try:
            meta = json.loads(meta_path.read_text("utf-8"))
            if meta.get("stamp") == stamp:
                return meta
        except (OSError, ValueError):
            pass
    out.mkdir(parents=True, exist_ok=True)
    t0 = time.time()
    pages = []
    for i, page in open_pages(path):
        n = i + 1
        w_in, h_in = round(page.rect.width / 72, 2), round(page.rect.height / 72, 2)
        view = render(page, VIEW_DPI)
        view.save(out / f"page-{n}.png", optimize=True)
        grid_overlay(view, VIEW_DPI).save(out / f"grid-page-{n}.png", optimize=True)
        vtext = vector_text(page) if path.suffix.lower() == ".pdf" else []
        is_vector = len(vtext) > 30 and not page.get_images()
        items = vtext if len(vtext) > 30 else []
        source = "vector text" if items else ""
        if not items and do_ocr:
            items = ocr_page(page)
            source = "OCR"
        kind, tubes, values = classify(items, view, is_vector)
        with open(out / f"text-page-{n}.tsv", "w", encoding="utf-8", newline="\n") as f:
            f.write("x_in\ty_in\tconf\ttext\n")
            for t in items:
                f.write(f"{t.x}\t{t.y}\t{t.conf}\t{t.text}\n")
        pages.append(
            {
                "page": n,
                "size_in": [w_in, h_in],
                "kind": kind,
                "vector": is_vector,
                "text_source": source or "none",
                "text_items": len(items),
                "tubes": tubes,
                "values": values[:200],
                "titles": [t.text for t in items if t.conf >= 0.6 and len(t.text) >= 4 and t.text.isupper()][:12],
                "phash": phash(view),
            }
        )
    meta = {
        "source": str(path.relative_to(src_root)).replace("\\", "/"),
        "out": str(out.relative_to(out_root)).replace("\\", "/"),
        "pages": pages,
        "seconds": round(time.time() - t0, 1),
        "stamp": stamp,
    }
    meta_path.write_text(json.dumps(meta, indent=1), "utf-8")
    return meta


# ---------------------------------------------------------------------------
# Collection-wide: duplicates, related documents, summaries, index
# ---------------------------------------------------------------------------
def hamming(a: str, b: str) -> int:
    return bin(int(a, 16) ^ int(b, 16)).count("1")


def relations(metas: list[dict]) -> dict[str, dict[str, list[str]]]:
    """Duplicates (same scan, by page hash) and related docs (similar values and tubes, same folder)."""
    rel: dict[str, dict[str, list[str]]] = {m["source"]: {"duplicates": [], "related": []} for m in metas}
    for i, a in enumerate(metas):
        for b in metas[i + 1 :]:
            dup = any(hamming(pa["phash"], pb["phash"]) <= 20 for pa in a["pages"] for pb in b["pages"])
            if dup:
                rel[a["source"]]["duplicates"].append(b["source"])
                rel[b["source"]]["duplicates"].append(a["source"])
                continue
            if Path(a["source"]).parent != Path(b["source"]).parent:
                continue
            ta = {v.upper().replace(" ", "") for p in a["pages"] for v in p["values"]} | {t for p in a["pages"] for t in p["tubes"]}
            tb = {v.upper().replace(" ", "") for p in b["pages"] for v in p["values"]} | {t for p in b["pages"] for t in p["tubes"]}
            if len(ta) >= 4 and len(tb) >= 4 and len(ta & tb) / len(ta | tb) >= 0.5:
                rel[a["source"]]["related"].append(b["source"])
                rel[b["source"]]["related"].append(a["source"])
    return rel


def write_summary(out_root: Path, meta: dict, rel: dict[str, list[str]]) -> None:
    out = out_root / meta["out"]
    lines = [
        f"# {meta['source']}",
        "",
        "Prepared by tools/prep/prep_sources.py. Text below is machine-read: OCR on hand lettering is incomplete",
        "and often wrong. Use it to find things on the page, and read every value from the image itself.",
        "",
    ]
    if rel["duplicates"]:
        lines += ["**Duplicate of** (same scan): " + ", ".join(rel["duplicates"]), ""]
    if rel["related"]:
        lines += ["**Possibly the same circuit as** (similar values/tubes): " + ", ".join(rel["related"]), ""]
    for p in meta["pages"]:
        n = p["page"]
        lines += [
            f"## Page {n}: {p['kind']}",
            "",
            f"- Size {p['size_in'][0]} × {p['size_in'][1]} in; {'vector drawing' if p['vector'] else 'scan/image'}; text from {p['text_source']} ({p['text_items']} items)",
            f"- Images: `page-{n}.png` (100 dpi: pixels ÷ 100 = inches), `grid-page-{n}.png` (grid every 0.5 in)",
        ]
        if p["tubes"]:
            lines.append("- Tubes mentioned: " + ", ".join(p["tubes"]))
        if p["titles"]:
            lines.append("- Headings: " + " · ".join(dict.fromkeys(p["titles"])))
        tsv = out / f"text-page-{n}.tsv"
        items = []
        if tsv.exists():
            for row in tsv.read_text("utf-8").splitlines()[1:]:
                x, y, conf, text = row.split("\t", 3)
                if float(conf) >= 0.5:
                    items.append(f"{text} ({float(x):.1f},{float(y):.1f})")
        if items:
            lines += ["- Text read (x,y in inches):", "  " + " · ".join(items[:250])]
        lines.append("")
    (out / "summary.md").write_text("\n".join(lines), "utf-8")


def write_index(out_root: Path, metas: list[dict], rels: dict) -> None:
    metas = sorted(metas, key=lambda m: m["source"].lower())
    (out_root / "index.json").write_text(
        json.dumps([{**{k: v for k, v in m.items() if k != "stamp"}, **rels[m["source"]]} for m in metas], indent=1), "utf-8"
    )
    lines = [
        "# Source documents",
        "",
        "Generated by tools/prep/prep_sources.py. Kinds are guesses from the text on each page.",
        "",
        "| Document | Pages | Kinds | Tubes | Duplicates / related |",
        "|---|---|---|---|---|",
    ]
    for m in metas:
        r = rels[m["source"]]
        dup = "; ".join([f"dup: {Path(d).name}" for d in r["duplicates"]] + [f"rel: {Path(d).name}" for d in r["related"]])
        tubes = ", ".join(sorted({t for p in m["pages"] for t in p["tubes"]}))
        lines.append(
            f"| [{m['source']}]({m['out']}/summary.md) | {len(m['pages'])} | {', '.join(p['kind'] for p in m['pages'])} | {tubes} | {dup} |"
        )
    (out_root / "index.md").write_text("\n".join(lines) + "\n", "utf-8")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("source_dir", type=Path)
    ap.add_argument("out_dir", type=Path)
    ap.add_argument("--only", help="only documents whose path contains this text")
    ap.add_argument("--workers", type=int, default=max(1, (os.cpu_count() or 2) - 1))
    ap.add_argument("--no-ocr", action="store_true")
    ap.add_argument("--force", action="store_true")
    a = ap.parse_args()

    src = a.source_dir.resolve()
    out = a.out_dir.resolve()
    if not src.is_dir():
        print(f"Not a folder: {src}", file=sys.stderr)
        return 1
    docs = sorted(p for p in src.rglob("*") if p.is_file() and p.suffix.lower() in DOC_EXT)
    todo = [p for p in docs if not a.only or a.only.lower() in str(p).lower()]
    print(f"{len(todo)} document(s) to prepare ({len(docs)} found) → {out}")
    out.mkdir(parents=True, exist_ok=True)

    metas, failed, t0 = [], [], time.time()
    with ProcessPoolExecutor(max_workers=a.workers) as pool:
        futs = {pool.submit(process, p, src, out, not a.no_ocr, a.force): p for p in todo}
        for k, f in enumerate(as_completed(futs), 1):
            p = futs[f]
            try:
                m = f.result()
                metas.append(m)
                kinds = ", ".join(pg["kind"] for pg in m["pages"])
                print(f"[{k}/{len(todo)}] {p.relative_to(src)}: {len(m['pages'])} page(s): {kinds}", flush=True)
            except Exception as e:  # keep going; report at the end
                failed.append((p, e))
                print(f"[{k}/{len(todo)}] FAILED {p.relative_to(src)}: {e}", flush=True)

    # Relations and the index cover everything processed so far, not just this run.
    all_metas = []
    for mp in out.rglob("meta.json"):
        try:
            all_metas.append(json.loads(mp.read_text("utf-8")))
        except (OSError, ValueError):
            pass
    rels = relations(all_metas)
    for m in all_metas:
        write_summary(out, m, rels[m["source"]])
    write_index(out, all_metas, rels)
    print(f"Done in {time.time() - t0:.0f}s: {len(metas)} prepared, {len(failed)} failed. Index: {out / 'index.md'}")
    for p, e in failed:
        print(f"  failed: {p}: {e}")
    return 1 if failed else 0


if __name__ == "__main__":  # required for multiprocessing on Windows
    sys.exit(main())
