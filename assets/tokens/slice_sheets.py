#!/usr/bin/env python3
"""
Slices 3x3 top-down sprite sheets in assets/tokens/sheets/<faction>.(jpg|png|webp)
into transparent small/ tokens and automatically rebuilds assets/tokens/manifest.js.

Usage:
    1. Save generated 3x3 sprite sheets into assets/tokens/sheets/:
         assets/tokens/sheets/custodes.jpg
         assets/tokens/sheets/deathguard.jpg
         assets/tokens/sheets/drukhari.jpg
         assets/tokens/sheets/greyknights.jpg
         assets/tokens/sheets/ig.jpg
         assets/tokens/sheets/orcs.jpg
         assets/tokens/sheets/tau.jpg
         assets/tokens/sheets/tyranids.jpg
         assets/tokens/sheets/worldeaters.jpg
    2. Run:
         python3 assets/tokens/slice_sheets.py
       (Requires Pillow: pip install pillow)
"""
import argparse
import collections
import json
import os
import sys

try:
    from PIL import Image
except ImportError:
    print("Error: Pillow is required. Install it once with:\n  pip install pillow", file=sys.stderr)
    sys.exit(1)

# Default 3x3 cell order (left-to-right, top-to-bottom)
DEFAULT_SLOTS = [
    "_infantry", "_elite", "_character",
    "_beast", "_monster", "_walker",
    "_tank", "_transport", "_artillery",
]

# Faction-specific 3x3 slot maps (alphabetical; matches every generated 3x3 sheet cell-for-cell)
FACTION_SLOTS = {
    "custodes": [
        "_infantry", "custodian-guard", "vexilus-praetor",
        "_mounted", "_character", "_elite",
        "sagittarum-guard", "_walker", "_tank",
    ],
    "deathguard": [
        "_infantry", "_elite", "_character",
        "_beast", "_monster", "_walker",
        "_tank", "_transport", "poxwalkers",
    ],
    "drukhari": [
        "_infantry", "wyches", "haemonculus",
        "_elite", "_flyer", "_character",
        "_transport", "_monster", "_mounted",
    ],
    "greyknights": [
        "_infantry", "interceptor-squad", "_elite",
        "paladin-squad", "_character", "castellan-crowe",
        "purgation-squad", "_walker", "_tank",
    ],
    "ig": [
        "_infantry", "_elite", "_character",
        "_mounted", "_monster", "_walker",
        "_tank", "_transport", "commissar",
    ],
    "orcs": [
        "_infantry", "_elite", "_character",
        "_mounted", "meganobz", "_walker",
        "_transport", "_tank", "weirdboy",
    ],
    "tau": [
        "_infantry", "pathfinder-team", "_character",
        "stealth-battlesuits", "_elite", "_beast",
        "_walker", "_tank", "_flyer",
    ],
    "tyranids": [
        "_infantry", "genestealers", "_elite",
        "_beast", "zoanthropes", "lictor",
        "_monster", "_character", "trygon",
    ],
    "worldeaters": [
        "_infantry", "jakhals", "_character",
        "eightbound", "_elite", "_monster",
        "_walker", "_transport", "_mounted",
    ],
}

FACTION_ALIASES = {
    "orks": "orcs",
    "death-guard": "deathguard",
    "death_guard": "deathguard",
    "grey-knights": "greyknights",
    "grey_knights": "greyknights",
    "world-eaters": "worldeaters",
    "world_eaters": "worldeaters",
}

EXT_PRIORITY = [".webp", ".png", ".svg", ".jpg", ".jpeg"]


def is_bg_pixel(r, g, b, thresh):
    return r >= thresh and g >= thresh and b >= thresh and (max(r, g, b) - min(r, g, b) <= 28)


def flood_remove_white(im, thresh=232):
    """Border flood-fill removes outer white background while preserving interior white highlights/skulls."""
    rgba = im.convert("RGBA")
    w, h = rgba.size
    px = rgba.load()
    visited = bytearray(w * h)
    q = collections.deque()

    def push(x, y):
        idx = y * w + x
        if visited[idx]:
            return
        r, g, b, a = px[x, y]
        if a == 0 or is_bg_pixel(r, g, b, thresh):
            visited[idx] = 1
            q.append((x, y))

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)

    while q:
        cx, cy = q.popleft()
        px[cx, cy] = (0, 0, 0, 0)
        if cx > 0: push(cx - 1, cy)
        if cx + 1 < w: push(cx + 1, cy)
        if cy > 0: push(cx, cy - 1)
        if cy + 1 < h: push(cx, cy + 1)

    # Soft anti-alias halo pass on pixels touching transparent background
    for y in range(1, h - 1):
        for x in range(1, w - 1):
            r, g, b, a = px[x, y]
            if a == 0:
                continue
            if r >= thresh - 24 and g >= thresh - 24 and b >= thresh - 24 and (max(r, g, b) - min(r, g, b) <= 30):
                if (px[x - 1, y][3] == 0 or px[x + 1, y][3] == 0 or
                        px[x, y - 1][3] == 0 or px[x, y + 1][3] == 0):
                    lum = (r + g + b) / 3.0
                    new_a = int(max(0, min(255, (255 - lum) * 3.5)))
                    px[x, y] = (r, g, b, new_a)

    return rgba


def keep_main_subject(rgba):
    """Drops tiny stray corner marks (e.g. watermarks) by keeping foreground blobs near the cell center."""
    w, h = rgba.size
    px = rgba.load()
    visited = bytearray(w * h)
    comps = []
    for y in range(h):
        for x in range(w):
            if px[x, y][3] < 24 or visited[y * w + x]:
                continue
            stack = [(x, y)]
            visited[y * w + x] = 1
            pts = []
            minx = maxx = x
            miny = maxy = y
            while stack:
                cx, cy = stack.pop()
                pts.append((cx, cy))
                if cx < minx: minx = cx
                if cx > maxx: maxx = cx
                if cy < miny: miny = cy
                if cy > maxy: maxy = cy
                for nx, ny in ((cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)):
                    if 0 <= nx < w and 0 <= ny < h and not visited[ny * w + nx] and px[nx, ny][3] >= 24:
                        visited[ny * w + nx] = 1
                        stack.append((nx, ny))
            comps.append((len(pts), minx, miny, maxx, maxy, pts))

    if len(comps) <= 1:
        return rgba

    comps.sort(key=lambda c: c[0], reverse=True)
    largest = comps[0][0]
    for size, minx, miny, maxx, maxy, pts in comps[1:]:
        # Drop small disconnected specks stuck on outer corners (e.g., <8% of subject & touching edge)
        at_corner = (maxx >= w - 6 and maxy >= h - 6) or (minx <= 5 and miny <= 5)
        if size < max(35, largest * 0.08) and (at_corner or size < largest * 0.015):
            for cx, cy in pts:
                px[cx, cy] = (0, 0, 0, 0)
    return rgba


def crop_and_fit(rgba, out_size, pad_frac=0.06):
    bbox = rgba.getbbox()
    if not bbox:
        return rgba.resize((out_size, out_size), Image.Resampling.LANCZOS)
    cropped = rgba.crop(bbox)
    cw, ch = cropped.size
    inner = max(8, int(round(out_size * (1.0 - 2.0 * pad_frac))))
    scale = min(inner / float(cw), inner / float(ch))
    nw = max(1, int(round(cw * scale)))
    nh = max(1, int(round(ch * scale)))
    resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", (out_size, out_size), (0, 0, 0, 0))
    canvas.paste(resized, ((out_size - nw) // 2, (out_size - nh) // 2), resized)
    return canvas


def scan_bucket(bucket_dir):
    out = {}
    if not os.path.isdir(bucket_dir):
        return out
    for fac in sorted(os.listdir(bucket_dir)):
        fac_dir = os.path.join(bucket_dir, fac)
        if not os.path.isdir(fac_dir) or fac.startswith("."):
            continue
        entries, best_rank = {}, {}
        for fn in sorted(os.listdir(fac_dir)):
            if fn.startswith("."):
                continue
            full = os.path.join(fac_dir, fn)
            if not os.path.isfile(full):
                continue
            stem, ext = os.path.splitext(fn)
            ext_l = ext.lower()
            if ext_l not in EXT_PRIORITY:
                continue
            rank = EXT_PRIORITY.index(ext_l)
            key = stem.lower()
            if key not in best_rank or rank < best_rank[key]:
                best_rank[key] = rank
                entries[key] = f"{fac}/{fn}"
        if entries:
            out[fac.lower()] = entries
    return out


def rebuild_manifest(base_dir):
    manifest = {
        "large": scan_bucket(os.path.join(base_dir, "large")),
        "small": scan_bucket(os.path.join(base_dir, "small")),
    }
    js_body = (
        "// assets/tokens/manifest.js (auto-generated by slice_sheets.py)\n"
        "(function (global) {\n"
        "  'use strict';\n"
        "  var WH = (global.WH = global.WH || {});\n"
        "  WH.tokenManifest = " + json.dumps(manifest, indent=2) + ";\n"
        "})(typeof globalThis !== 'undefined' ? globalThis : window);\n"
    )
    out_path = os.path.join(base_dir, "manifest.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(js_body)
    n_l = sum(len(v) for v in manifest["large"].values())
    n_s = sum(len(v) for v in manifest["small"].values())
    print(f"Updated {out_path} ({n_l} large, {n_s} small tokens).")


def slice_sheet(sheet_path, faction, out_dir, out_size=128, thresh=232):
    slots = FACTION_SLOTS.get(faction, DEFAULT_SLOTS)
    with Image.open(sheet_path) as im:
        im = im.convert("RGBA")
        w, h = im.size
        cw, ch = w / 3.0, h / 3.0
        os.makedirs(out_dir, exist_ok=True)
        for idx, slot in enumerate(slots):
            row, col = divmod(idx, 3)
            box = (
                int(round(col * cw)),
                int(round(row * ch)),
                int(round((col + 1) * cw)),
                int(round((row + 1) * ch)),
            )
            cell = im.crop(box)
            cell = flood_remove_white(cell, thresh=thresh)
            cell = keep_main_subject(cell)
            token = crop_and_fit(cell, out_size=out_size)
            dst = os.path.join(out_dir, f"{slot}.webp")
            token.save(dst, "WEBP", quality=86, method=6)
        print(f"Sliced {faction}: {len(slots)} tokens -> {out_dir}")


def main():
    ap = argparse.ArgumentParser(description="Slice 3x3 sprite sheets into assets/tokens/small/<faction>/")
    ap.add_argument("--size", type=int, default=128, help="Output token size in px (default: 128)")
    ap.add_argument("--thresh", type=int, default=232, help="White background threshold 0-255 (default: 232)")
    args = ap.parse_args()

    base_dir = os.path.dirname(os.path.abspath(__file__))
    sheets_dir = os.path.join(base_dir, "sheets")
    small_dir = os.path.join(base_dir, "small")
    os.makedirs(sheets_dir, exist_ok=True)
    os.makedirs(small_dir, exist_ok=True)

    found = 0
    for fn in sorted(os.listdir(sheets_dir)):
        if fn.startswith("."):
            continue
        stem, ext = os.path.splitext(fn)
        if ext.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        faction = stem.lower()
        faction = FACTION_ALIASES.get(faction, faction)
        slice_sheet(
            os.path.join(sheets_dir, fn),
            faction,
            os.path.join(small_dir, faction),
            out_size=args.size,
            thresh=args.thresh,
        )
        found += 1

    if found == 0:
        print(f"No sprite sheets found in {sheets_dir}. Save e.g. custodes.jpg there and re-run.")
    rebuild_manifest(base_dir)


if __name__ == "__main__":
    main()
