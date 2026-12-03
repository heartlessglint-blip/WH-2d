#!/usr/bin/env python3
"""
Processes custom unit images in assets/tokens/large/ and rebuilds assets/tokens/manifest.js.

Usage:
    # 1. Drop raw unique unit images (even with white backgrounds) into:
    #      assets/tokens/large/deathguard/typhus.jpg
    #      assets/tokens/large/deathguard/mortarion.jpg
    #      ...
    # 2. Run ONE command to strip white backgrounds -> transparent 256px WebP in large/,
    #    generate matching 64px WebP thumbnails in small/, and update manifest.js:
    #
    #      python3 assets/tokens/build_manifest.py --clean-large --make-small
    #
    # Or just re-index existing files without modifying images:
    #      python3 assets/tokens/build_manifest.py
"""
import argparse
import collections
import json
import os
import sys

EXT_PRIORITY = [".webp", ".png", ".svg", ".jpg", ".jpeg"]


def is_bg_pixel(r, g, b, thresh):
    return r >= thresh and g >= thresh and b >= thresh and (max(r, g, b) - min(r, g, b) <= 28)


def flood_remove_white(im, thresh=232):
    """Border flood-fill removes outer white background while preserving interior white bone/highlights."""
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
    """Drops tiny detached corner marks/watermarks while keeping all parts of the main miniature."""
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
        at_corner = (maxx >= w - 12 and maxy >= h - 12) or (minx <= 10 and miny <= 10)
        if size < max(45, largest * 0.08) and (at_corner or size < largest * 0.015):
            for cx, cy in pts:
                px[cx, cy] = (0, 0, 0, 0)
    return rgba


def crop_and_fit(rgba, out_size, pad_frac=0.05):
    from PIL import Image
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


def clean_large_images(base_dir, large_size=256, thresh=232):
    """Strips white background from raw .jpg/.jpeg/.png files in large/ and writes transparent .webp."""
    try:
        from PIL import Image
    except ImportError:
        print("Pillow not installed (pip install pillow) — skipping --clean-large.", file=sys.stderr)
        return 0
    large_dir = os.path.join(base_dir, "large")
    if not os.path.isdir(large_dir):
        return 0
    cleaned = 0
    for fac in sorted(os.listdir(large_dir)):
        fac_dir = os.path.join(large_dir, fac)
        if not os.path.isdir(fac_dir) or fac.startswith("."):
            continue
        for fn in sorted(os.listdir(fac_dir)):
            stem, ext = os.path.splitext(fn)
            if ext.lower() not in (".jpg", ".jpeg", ".png"):
                continue
            src_path = os.path.join(fac_dir, fn)
            dst_path = os.path.join(fac_dir, stem.lower() + ".webp")
            if os.path.exists(dst_path) and os.path.getmtime(dst_path) >= os.path.getmtime(src_path):
                continue
            with Image.open(src_path) as im:
                rgba = im.convert("RGBA")
                # Only flood-remove white if corners are opaque white
                w, h = rgba.size
                corners = [rgba.getpixel((0, 0)), rgba.getpixel((w - 1, 0)), rgba.getpixel((0, h - 1)), rgba.getpixel((w - 1, h - 1))]
                if any(c[3] > 200 and is_bg_pixel(c[0], c[1], c[2], thresh) for c in corners):
                    rgba = flood_remove_white(rgba, thresh=thresh)
                    rgba = keep_main_subject(rgba)
                out_im = crop_and_fit(rgba, out_size=large_size)
                out_im.save(dst_path, "WEBP", quality=88, method=6)
                cleaned += 1
    return cleaned


def make_small_thumbnails(base_dir, size=64):
    try:
        from PIL import Image
    except ImportError:
        print("Pillow not installed (pip install pillow) — skipping --make-small.", file=sys.stderr)
        return 0
    large_dir = os.path.join(base_dir, "large")
    small_dir = os.path.join(base_dir, "small")
    if not os.path.isdir(large_dir):
        return 0
    created = 0
    for fac in sorted(os.listdir(large_dir)):
        src_fac = os.path.join(large_dir, fac)
        if not os.path.isdir(src_fac) or fac.startswith("."):
            continue
        dst_fac = os.path.join(small_dir, fac)
        os.makedirs(dst_fac, exist_ok=True)
        # Prefer .webp over raw .jpg/.png when both exist for the same stem
        best_by_stem = {}
        for fn in sorted(os.listdir(src_fac)):
            stem, ext = os.path.splitext(fn)
            ext_l = ext.lower()
            if ext_l not in (".webp", ".png", ".jpg", ".jpeg"):
                continue
            rank = EXT_PRIORITY.index(ext_l)
            key = stem.lower()
            if key not in best_by_stem or rank < best_by_stem[key][0]:
                best_by_stem[key] = (rank, fn)
        for key, (_, fn) in sorted(best_by_stem.items()):
            dst_path = os.path.join(dst_fac, key + ".webp")
            src_path = os.path.join(src_fac, fn)
            if os.path.exists(dst_path) and os.path.getmtime(dst_path) >= os.path.getmtime(src_path):
                continue
            with Image.open(src_path) as im:
                im = im.convert("RGBA")
                im.thumbnail((size, size), Image.Resampling.LANCZOS)
                im.save(dst_path, "WEBP", quality=82, method=6)
                created += 1
    return created


def scan_bucket(bucket_dir):
    out = {}
    if not os.path.isdir(bucket_dir):
        return out
    for fac in sorted(os.listdir(bucket_dir)):
        fac_dir = os.path.join(bucket_dir, fac)
        if not os.path.isdir(fac_dir) or fac.startswith("."):
            continue
        entries = {}
        best_rank = {}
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


def main():
    ap = argparse.ArgumentParser(description="Clean large/ tokens, build small/ thumbnails, and update assets/tokens/manifest.js")
    ap.add_argument("--clean-large", action="store_true", help="Strip white background from .jpg/.png in large/ -> transparent 256px .webp")
    ap.add_argument("--large-size", type=int, default=256, help="Output size for --clean-large (default: 256)")
    ap.add_argument("--thresh", type=int, default=232, help="White background threshold 0-255 (default: 232)")
    ap.add_argument("--make-small", action="store_true", help="Auto-generate 64x64 WebP thumbnails in small/ from large/")
    ap.add_argument("--size", type=int, default=64, help="Thumbnail max dimension for --make-small (default: 64)")
    args = ap.parse_args()

    base_dir = os.path.dirname(os.path.abspath(__file__))
    os.makedirs(os.path.join(base_dir, "large"), exist_ok=True)
    os.makedirs(os.path.join(base_dir, "small"), exist_ok=True)

    if args.clean_large:
        n_clean = clean_large_images(base_dir, large_size=args.large_size, thresh=args.thresh)
        print(f"Cleaned {n_clean} large/ token(s) to transparent {args.large_size}px WebP.")

    if args.make_small:
        n_thumb = make_small_thumbnails(base_dir, size=args.size)
        print(f"Generated/updated {n_thumb} small/ thumbnail(s).")

    manifest = {
        "large": scan_bucket(os.path.join(base_dir, "large")),
        "small": scan_bucket(os.path.join(base_dir, "small")),
    }
    n_large = sum(len(v) for v in manifest["large"].values())
    n_small = sum(len(v) for v in manifest["small"].values())

    js_body = (
        "// assets/tokens/manifest.js (auto-generated by build_manifest.py)\n"
        "(function (global) {\n"
        "  'use strict';\n"
        "  var WH = (global.WH = global.WH || {});\n"
        "  WH.tokenManifest = " + json.dumps(manifest, indent=2) + ";\n"
        "})(typeof globalThis !== 'undefined' ? globalThis : window);\n"
    )
    out_path = os.path.join(base_dir, "manifest.js")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(js_body)
    print(f"Wrote {out_path} ({n_large} large, {n_small} small tokens indexed).")


if __name__ == "__main__":
    main()
