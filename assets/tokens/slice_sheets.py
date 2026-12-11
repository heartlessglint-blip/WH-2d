#!/usr/bin/env python3
"""
Slices 3x3 top-down sprite sheets in assets/tokens/sheets/<name>.(jpg|png|webp)
into transparent small/ tokens, processes standalone character sprites placed in
assets/tokens/large/<faction>/*.{png,jpg,jpeg} into transparent large/ (256px)
and small/ (128px) WebP tokens, and automatically rebuilds assets/tokens/manifest.js.

Performance & Cleanup:
    - By default, sheets and raw large/ images whose .webp outputs are already
      up-to-date are skipped automatically (pass --force to re-process all).
    - You can safely delete/archive sliced files from sheets/ and raw
      .png/.jpg/.jpeg files from large/<faction>/ once their .webp tokens exist.
      NEVER delete the generated .webp files in large/<faction>/ or small/<faction>/.

Usage:
    python3 assets/tokens/slice_sheets.py
    python3 assets/tokens/slice_sheets.py --force
    python3 assets/tokens/slice_sheets.py --prune-raw-large
"""
import argparse
import collections
import json
import os
import shutil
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
    "admech": [
        "_infantry", "_elite", "_character",
        "kataphron-breachers", "kastelan-robots", "_mounted",
        "_walker", "_transport", "_tank",
    ],
    "aeldari": [
        "_infantry", "_elite", "_character",
        "troupe", "_mounted", "wraithguard",
        "_walker", "_transport", "_tank",
    ],
    "chaosdaemons": [
        "bloodletters", "plaguebearers", "pink-horrors",
        "daemonettes", "_character", "_beast",
        "_mounted", "_monster", "soul-grinder",
    ],
    "chaosknights": [
        "war-dog-brigand", "_walker", "war-dog-executioner",
        "knight-abominant", "_character", "knight-rampager",
        "knight-ruinator", "knight-despoiler", "knight-tyrant",
    ],
    "chaosspacemarines": [
        "_infantry", "cultist-mob", "_character",
        "_elite", "possessed", "raptors",
        "_walker", "_monster", "_transport",
    ],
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
    "emperorschildren": [
        "_infantry", "noise-marines", "_character",
        "_elite", "daemonettes", "_monster",
        "_transport", "_walker", "_tank",
    ],
    "greyknights": [
        "_infantry", "interceptor-squad", "_elite",
        "paladin-squad", "_character", "castellan-crowe",
        "purgation-squad", "_walker", "_tank",
    ],
    "gsc": [
        "_infantry", "acolyte-hybrids-with-autopistols", "_character",
        "aberrants", "purestrain-genestealers", "_mounted",
        "patriarch", "achilles-ridgerunners", "_tank",
    ],
    "ig": [
        "_infantry", "_elite", "_character",
        "_mounted", "_monster", "_walker",
        "_tank", "_transport", "commissar",
    ],
    "imperialknights": [
        "armiger-helverin", "_walker", "canis-rex",
        "_character", "knight-crusader", "knight-gallant",
        "knight-defender", "knight-castellan", "knight-valiant",
    ],
    "sororitas": [
        "_infantry", "_elite", "_character",
        "_flyer", "_beast", "_walker",
        "_transport", "_tank", "_artillery",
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
    "thousandsons": [
        "_infantry", "_elite", "_character",
        "tzaangors", "_mounted", "_monster",
        "_transport", "_walker", "_tank",
    ],
    "tyranids": [
        "_infantry", "genestealers", "_elite",
        "_beast", "zoanthropes", "lictor",
        "_monster", "_character", "trygon",
    ],
    "votann": [
        "_infantry", "hernkyn-yaegirs", "_character",
        "_elite", "cthonian-beserks", "ironkin-steeljacks",
        "_mounted", "_transport", "_tank",
    ],
    "worldeaters": [
        "_infantry", "jakhals", "_character",
        "eightbound", "_elite", "_monster",
        "_walker", "_transport", "_mounted",
    ],
}

# Combined multi-faction 3x3 sheets: each cell is (faction, primary_slug, [extra_alias_slugs])
MULTI_FACTION_SHEETS = {
    "knights_walkers": [
        # Row 1: Imperial Knights Armigers
        ("imperialknights", "armiger-helverin", []),
        ("imperialknights", "armiger-warglaive", ["_walker"]),
        ("imperialknights", "armiger-warglaive-alt", []),
        # Row 2: Chaos Knights War Dogs (Part 1)
        ("chaosknights", "war-dog-brigand", []),
        ("chaosknights", "war-dog-karnivore", ["_walker"]),
        ("chaosknights", "war-dog-stalker", []),
        # Row 3: Chaos Knights War Dogs (Part 2)
        ("chaosknights", "war-dog-huntsman", []),
        ("chaosknights", "war-dog-executioner", []),
        ("chaosknights", "war-dog-stalker-alt", []),
    ],
}

# Exact unit-slug aliases duplicated from generic fallback cells on single-faction sheets
FACTION_EXTRA_COPIES = {
    "admech": {
        "_elite": ["corpuscarii-electro-priests", "fulgurite-electro-priests"],
        "_character": ["_monster"],
        "kataphron-breachers": ["kataphron-destroyers"],
        "_mounted": ["_beast"],
    },
    "aeldari": {
        "_infantry": ["guardian-defenders", "storm-guardians", "dire-avengers", "rangers", "corsair-voidreavers"],
        "_elite": ["fire-dragons", "howling-banshees", "striking-scorpions", "dark-reapers", "warp-spiders", "swooping-hawks"],
        "_character": [
            "eldrad-ulthran", "farseer", "autarch", "autarch-wayleaper", "spiritseer",
            "asurmen", "jain-zar", "fuegan", "lhykhis", "maugan-ra", "baharroth", "yvraine", "solitaire",
        ],
        "troupe": ["troupe-master", "shadowseer", "death-jester", "corsair-voidscarred"],
        "_mounted": ["windriders", "shining-spears", "shroud-runners", "skyweavers", "farseer-skyrunner", "autarch-skyrunner", "warlock-skyrunners"],
        "wraithguard": ["wraithblades"],
        "_walker": ["wraithlord", "war-walkers", "avatar-of-khaine", "wraithknight"],
        "_transport": ["wave-serpent", "starweaver"],
        "_tank": ["fire-prism", "falcon", "night-spinner", "voidweaver", "vyper"],
    },
    "chaosdaemons": {
        "_character": ["belakor"],
        "_beast": ["flesh-hounds", "fiends", "beasts-of-nurgle", "nurglings", "screamers"],
        "_mounted": ["bloodcrushers", "seekers", "plague-drones"],
        "_monster": ["bloodthirster", "skarbrand", "great-unclean-one", "rotigus", "lord-of-change", "kairos-fateweaver", "keeper-of-secrets", "shalaxi-helbane"],
    },
    "chaosknights": {
        "_walker": ["war-dog-karnivore"],
        "_character": ["knight-desecrator"],
    },
    "chaosspacemarines": {
        "_infantry": ["legionaries", "chosen", "havocs", "nemesis-claw", "chaos-bikers"],
        "cultist-mob": ["accursed-cultists", "traitor-guardsmen-squad", "fellgor-beastmen"],
        "_character": [
            "abaddon-the-despoiler", "chaos-lord", "chaos-lord-in-terminator-armour",
            "dark-apostle", "dark-commune", "fabius-bile", "huron-blackheart",
            "master-of-executions", "master-of-possession", "sorcerer",
            "sorcerer-in-terminator-armour", "warpsmith", "cypher", "vashtorr-the-arkifane",
        ],
        "_elite": ["chaos-terminators", "obliterators"],
        "possessed": ["chaos-spawn"],
        "raptors": ["warp-talons", "chaos-lord-with-jump-pack", "haarken-worldclaimer", "_flyer"],
        "_walker": ["helbrute"],
        "_monster": ["forgefiend", "maulerfiend", "venomcrawler", "defiler", "daemon-prince", "daemon-prince-with-wings"],
        "_transport": ["_tank", "chaos-rhino", "chaos-land-raider", "chaos-predator-destructor", "chaos-predator-annihilator", "chaos-vindicator"],
    },
    "gsc": {
        "_infantry": ["neophyte-hybrids", "brood-brothers-shock-troops"],
        "acolyte-hybrids-with-autopistols": ["acolyte-hybrids-with-hand-flamers", "hybrid-metamorphs", "_elite"],
        "_character": [
            "primus", "magus", "abominant", "benefictus", "kelermorph",
            "reductus-saboteur", "acolyte-iconward", "biophagus", "locus",
            "nexos", "clamavus", "sanctus",
        ],
        "purestrain-genestealers": ["_beast"],
        "_mounted": ["atalan-jackals", "jackal-alphus"],
        "patriarch": ["_monster"],
        "achilles-ridgerunners": ["brood-brothers-scout-sentinels", "_walker"],
        "_tank": [
            "_transport", "goliath-rockgrinder", "goliath-truck",
            "brood-brothers-leman-russ", "brood-brothers-hellhound", "brood-brothers-chimera",
        ],
    },
    "imperialknights": {
        "_walker": ["armiger-warglaive"],
        "_character": ["knight-paladin"],
    },
    "votann": {
        "ironkin-steeljacks": [
            "ironkin-steeljacks-with-heavy-volkanite-disintegrators",
            "ironkin-steeljacks-with-melee-weapons",
        ],
        "_transport": ["sagitaur", "kapricus-carrier", "kapricus-defenders"],
        "_tank": ["hekaton-land-fortress"],
        "_elite": ["einhyr-hearthguard", "brokhyr-thunderkyn"],
    },
}

# Fallback generic _character slug source when individual large/ sprites exist
LARGE_CHARACTER_FALLBACK = {
    "imperialknights": "knight-paladin",
    "chaosknights": "knight-desecrator",
}

FACTION_ALIASES = {
    "adeptusmechanicus": "admech",
    "adeptus-mechanicus": "admech",
    "adeptus_mechanicus": "admech",
    "mechanicus": "admech",
    "orks": "orcs",
    "eldar": "aeldari",
    "craftworlds": "aeldari",
    "asuryani": "aeldari",
    "csm": "chaosspacemarines",
    "chaos-space-marines": "chaosspacemarines",
    "chaos_space_marines": "chaosspacemarines",
    "heretic-astartes": "chaosspacemarines",
    "heretic_astartes": "chaosspacemarines",
    "genestealer-cults": "gsc",
    "genestealer_cults": "gsc",
    "genestealercults": "gsc",
    "chaos-daemons": "chaosdaemons",
    "chaos_daemons": "chaosdaemons",
    "daemons": "chaosdaemons",
    "chaos-knights": "chaosknights",
    "chaos_knights": "chaosknights",
    "ck": "chaosknights",
    "death-guard": "deathguard",
    "death_guard": "deathguard",
    "grey-knights": "greyknights",
    "grey_knights": "greyknights",
    "imperial-knights": "imperialknights",
    "imperial_knights": "imperialknights",
    "ik": "imperialknights",
    "knights": "imperialknights",
    "knights-walkers": "knights_walkers",
    "armigers-wardogs": "knights_walkers",
    "armigers_wardogs": "knights_walkers",
    "walkers": "knights_walkers",
    "leagues-of-votann": "votann",
    "leagues_of_votann": "votann",
    "lov": "votann",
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


def process_single_sprite(im, out_size, thresh=232):
    cleaned = flood_remove_white(im, thresh=thresh)
    cleaned = keep_main_subject(cleaned)
    return crop_and_fit(cleaned, out_size=out_size)


def outputs_up_to_date(src_path, dst_paths):
    if not dst_paths:
        return False
    src_m = os.path.getmtime(src_path)
    return all(os.path.isfile(p) and os.path.getmtime(p) >= src_m for p in dst_paths)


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


def slice_sheet(sheet_path, faction, out_dir, out_size=128, thresh=232, force=False):
    slots = FACTION_SLOTS.get(faction, DEFAULT_SLOTS)
    extra_copies = FACTION_EXTRA_COPIES.get(faction, {})
    expected = []
    for slot in slots:
        expected.append(os.path.join(out_dir, f"{slot}.webp"))
        for alias_slug in extra_copies.get(slot, ()):
            expected.append(os.path.join(out_dir, f"{alias_slug}.webp"))
    if not force and outputs_up_to_date(sheet_path, expected):
        print(f"Skipped {faction} (up to date; use --force to re-slice).")
        return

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
            token = process_single_sprite(im.crop(box), out_size=out_size, thresh=thresh)
            dst = os.path.join(out_dir, f"{slot}.webp")
            token.save(dst, "WEBP", quality=86, method=6)
            for alias_slug in extra_copies.get(slot, ()):
                shutil.copyfile(dst, os.path.join(out_dir, f"{alias_slug}.webp"))
        print(f"Sliced {faction}: {len(slots)} cells (+{sum(len(v) for v in extra_copies.values())} aliases) -> {out_dir}")


def slice_multi_faction_sheet(sheet_path, sheet_key, small_dir, out_size=128, thresh=232, force=False):
    cells = MULTI_FACTION_SHEETS[sheet_key]
    expected = []
    for fac, slug, aliases in cells:
        fac_dir = os.path.join(small_dir, fac)
        expected.append(os.path.join(fac_dir, f"{slug}.webp"))
        for alias_slug in aliases:
            expected.append(os.path.join(fac_dir, f"{alias_slug}.webp"))
    if not force and outputs_up_to_date(sheet_path, expected):
        print(f"Skipped multi-faction sheet {sheet_key} (up to date; use --force to re-slice).")
        return

    counts = {}
    with Image.open(sheet_path) as im:
        im = im.convert("RGBA")
        w, h = im.size
        cw, ch = w / 3.0, h / 3.0
        for idx, (fac, slug, aliases) in enumerate(cells):
            row, col = divmod(idx, 3)
            box = (
                int(round(col * cw)),
                int(round(row * ch)),
                int(round((col + 1) * cw)),
                int(round((row + 1) * ch)),
            )
            fac_dir = os.path.join(small_dir, fac)
            os.makedirs(fac_dir, exist_ok=True)
            token = process_single_sprite(im.crop(box), out_size=out_size, thresh=thresh)
            dst = os.path.join(fac_dir, f"{slug}.webp")
            token.save(dst, "WEBP", quality=86, method=6)
            for alias_slug in aliases:
                shutil.copyfile(dst, os.path.join(fac_dir, f"{alias_slug}.webp"))
            counts[fac] = counts.get(fac, 0) + 1 + len(aliases)
    summary = ", ".join(f"{k}={v}" for k, v in sorted(counts.items()))
    print(f"Sliced multi-faction sheet {sheet_key}: {summary}")


def process_large_singles(large_dir, small_dir, large_size=256, small_size=128, thresh=232, force=False, prune_raw=False):
    """Converts raw .png/.jpg/.jpeg individual sprites in assets/tokens/large/<faction>/ to transparent WebP."""
    if not os.path.isdir(large_dir):
        return 0
    total = 0
    for fac in sorted(os.listdir(large_dir)):
        fac_large = os.path.join(large_dir, fac)
        if not os.path.isdir(fac_large) or fac.startswith("."):
            continue
        fac_key = FACTION_ALIASES.get(fac.lower(), fac.lower())
        fac_small = os.path.join(small_dir, fac_key)
        os.makedirs(fac_small, exist_ok=True)
        done = 0
        skipped = 0
        pruned = 0
        for fn in sorted(os.listdir(fac_large)):
            if fn.startswith("."):
                continue
            stem, ext = os.path.splitext(fn)
            if ext.lower() not in (".png", ".jpg", ".jpeg"):
                continue
            src = os.path.join(fac_large, fn)
            if not os.path.isfile(src):
                continue
            slug = stem.lower().replace("_", "-")
            dst_l = os.path.join(fac_large, f"{slug}.webp")
            dst_s = os.path.join(fac_small, f"{slug}.webp")
            if not force and outputs_up_to_date(src, [dst_l, dst_s]):
                skipped += 1
            else:
                with Image.open(src) as im:
                    cleaned = flood_remove_white(im.convert("RGBA"), thresh=thresh)
                    cleaned = keep_main_subject(cleaned)
                    tok_large = crop_and_fit(cleaned, out_size=large_size)
                    tok_small = crop_and_fit(cleaned, out_size=small_size)
                tok_large.save(dst_l, "WEBP", quality=88, method=6)
                tok_small.save(dst_s, "WEBP", quality=86, method=6)
                done += 1
                total += 1
            if prune_raw and os.path.isfile(dst_l) and os.path.isfile(dst_s):
                os.remove(src)
                pruned += 1
        # Ensure _character fallback exists in small/<faction>/ when large/ characters exist
        fb_slug = LARGE_CHARACTER_FALLBACK.get(fac_key)
        if fb_slug:
            fb_src = os.path.join(fac_small, f"{fb_slug}.webp")
            fb_dst = os.path.join(fac_small, "_character.webp")
            if os.path.isfile(fb_src) and not os.path.isfile(fb_dst):
                shutil.copyfile(fb_src, fb_dst)
        if done or skipped or pruned:
            print(f"Large singles ({fac_key}): {done} converted, {skipped} skipped" + (f", {pruned} raw removed" if pruned else ""))
    return total


def main():
    ap = argparse.ArgumentParser(description="Slice 3x3 sprite sheets & process large/ single sprites")
    ap.add_argument("--size", type=int, default=128, help="Output small token size in px (default: 128)")
    ap.add_argument("--large-size", type=int, default=256, help="Output large token size in px (default: 256)")
    ap.add_argument("--thresh", type=int, default=232, help="White background threshold 0-255 (default: 232)")
    ap.add_argument("--force", action="store_true", help="Re-process even when .webp outputs are newer than source")
    ap.add_argument("--prune-raw-large", action="store_true", help="Delete raw .png/.jpg/.jpeg files in large/ after creating .webp tokens")
    args = ap.parse_args()

    base_dir = os.path.dirname(os.path.abspath(__file__))
    sheets_dir = os.path.join(base_dir, "sheets")
    small_dir = os.path.join(base_dir, "small")
    large_dir = os.path.join(base_dir, "large")
    os.makedirs(sheets_dir, exist_ok=True)
    os.makedirs(small_dir, exist_ok=True)
    os.makedirs(large_dir, exist_ok=True)

    found = 0
    for fn in sorted(os.listdir(sheets_dir)):
        if fn.startswith("."):
            continue
        stem, ext = os.path.splitext(fn)
        if ext.lower() not in (".jpg", ".jpeg", ".png", ".webp"):
            continue
        key = FACTION_ALIASES.get(stem.lower(), stem.lower())
        sheet_path = os.path.join(sheets_dir, fn)
        if key in MULTI_FACTION_SHEETS:
            slice_multi_faction_sheet(sheet_path, key, small_dir, out_size=args.size, thresh=args.thresh, force=args.force)
        else:
            slice_sheet(
                sheet_path,
                key,
                os.path.join(small_dir, key),
                out_size=args.size,
                thresh=args.thresh,
                force=args.force,
            )
        found += 1

    large_cnt = process_large_singles(
        large_dir,
        small_dir,
        large_size=args.large_size,
        small_size=args.size,
        thresh=args.thresh,
        force=args.force,
        prune_raw=args.prune_raw_large,
    )

    if found == 0 and large_cnt == 0:
        print(f"No new sheets in {sheets_dir} or raw singles in {large_dir}. Rebuilding manifest from existing tokens...")
    rebuild_manifest(base_dir)


if __name__ == "__main__":
    main()
