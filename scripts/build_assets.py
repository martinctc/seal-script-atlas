#!/usr/bin/env python3
"""Build the runtime data and web fonts for 小篆 Atlas.

Inputs are pinned snapshots in .cache/seal-research (or $SEAL_RESEARCH_DIR):
  SealSources.txt                         Unicode 18.0.0 UCD
  OpenCC/                                 BYVoid/OpenCC @ 553a897...
  kaiyuan/                                frankslin/kaiyuan-small-seal-font @ 9743369...
  LxgwSeal/                               lxgw/LxgwSeal @ 2b1d011...
  zdic/                                   changweihua/hanzi-glyphs-svg @ 0760adb...
                                          seal layer: index, provenance, 151 fill SVGs

Outputs:
  src/data/seal-data.json                 identities, dictionaries, metadata
  src/data/glyphs.json                    glyph tier + per-glyph provenance
  src/data/font-chunks.json               unicode-range chunk manifest
  src/font-faces.css                      generated @font-face rules
  public/fonts/lxgw-seal-web.woff2        Seal-block subset of LXGW Seal
  public/fonts/seal-atlas-reviewed.woff2  Kaiyuan approved starter chunk
  public/fonts/seal-atlas-reviewed.part-*.woff2  Kaiyuan approved chunks
  public/fonts/seal-atlas-provisional.woff2  Kaiyuan aligned/manual starter chunk
  public/fonts/seal-atlas-provisional.part-*.woff2  Kaiyuan provisional chunks
  public/fonts/seal-atlas-zdic.woff2      漢典 (CC0) unverified gap fills
  public/licenses/*                       third-party licence texts

Templates in scripts/templates/ supply the official SIL OFL 1.1 text (the
upstream Kaiyuan OFL.txt is not official and is not copied), its explanatory
addendum, and the 漢典 CC0 notice.
"""
from __future__ import annotations

import calendar
import collections
import csv
import hashlib
import json
import os
import re
import shutil
import sys
from pathlib import Path

from fontTools import subset
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.cu2quPen import Cu2QuPen
from fontTools.pens.roundingPen import RoundingPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(os.environ.get("SEAL_RESEARCH_DIR", ROOT / ".cache" / "seal-research"))
DATA_OUT = ROOT / "src" / "data"
FONT_OUT = ROOT / "public" / "fonts"
LICENSE_OUT = ROOT / "public" / "licenses"
TEMPLATE_DIR = ROOT / "scripts" / "templates"
PRESETS_FILE = ROOT / "src" / "lib" / "presets.ts"
FONT_CHUNKS_OUT = DATA_OUT / "font-chunks.json"
FONT_FACES_OUT = ROOT / "src" / "font-faces.css"
ZDIC_MANIFEST = ROOT / "scripts" / "zdic-fills.json"

SEAL_MIN = 0x3D000
SEAL_MAX = 0x3FC3F
UPM = 1000
BUILD_DATE = "2026-12-25"
FONT_CHUNK_SIZE = 128
STARTER_REFERENT_LIMIT = 128
TIER_FAMILIES = {
    "lxgw": "Seal Atlas LXGW",
    "reviewed": "Seal Atlas Reviewed",
    "provisional": "Seal Atlas Provisional",
    "zdic": "Seal Atlas Zdic",
}

PINNED = {
    "unicode_seal_sources": "https://www.unicode.org/Public/18.0.0/ucd/SealSources.txt",
    "opencc": "553a89715de7a5dabcd5706b8987179e7fe82eec",
    "kaiyuan": "97433695858330ec9fdb7de9c4604da2f635eba6",
    "lxgwseal": "2b1d01195168110b9a8f3a8abaff844ff22fa716",
    "hanzi_glyphs_svg": "0760adbb5ec94dca127dcffbdafcc94321e026dd",
}


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def read_lines(path: Path) -> list[str]:
    return path.read_text(encoding="utf-8-sig").splitlines()


def read_dict(path: Path) -> dict[str, list[str]]:
    out: dict[str, list[str]] = {}
    for line in read_lines(path):
        if not line or line.startswith("#") or "\t" not in line:
            continue
        key, value = line.split("\t", 1)
        out[key] = value.split(" ")
    return out


def cp_hex(cp: int) -> str:
    return f"{cp:05X}"


def cp_str(cp: str) -> str:
    return f"U+{cp}"


def lean(obj) -> str:
    return json.dumps(obj, ensure_ascii=False, separators=(",", ":"))


# --------------------------------------------------------------------------
# Inputs
# --------------------------------------------------------------------------

def load_seal_sources():
    props: dict[str, dict[str, str]] = collections.defaultdict(dict)
    for line in read_lines(CACHE / "SealSources.txt"):
        if not line or line.startswith("#"):
            continue
        cp, prop, value = line.split("\t")
        if not cp.startswith("U+"):
            continue
        props[cp[2:]][prop] = value
    return props


def load_lxgw_cps() -> set[str]:
    font = TTFont(CACHE / "LxgwSeal" / "TTF" / "LXGWSeal-Regular.ttf")
    cmap = font.getBestCmap()
    return {cp_hex(cp) for cp in cmap if SEAL_MIN <= cp <= SEAL_MAX}


def load_glyph_rows():
    """Provenance rows keyed by Seal code point, preferring approved rows."""
    path = CACHE / "kaiyuan" / "data" / "provenance" / "glyphs.csv"
    rank = {"approved": 3, "manual": 2, "aligned": 1}
    rows: dict[str, dict[str, str]] = {}
    with open(path, encoding="utf-8-sig", newline="") as fh:
        for row in csv.DictReader(fh):
            cp = row["codepoint"].strip().upper()
            if not re.fullmatch(r"[0-9A-F]{5}", cp):
                continue
            if not (CACHE / "kaiyuan" / "glyphs" / f"u{cp}.svg").exists():
                continue
            old = rows.get(cp)
            if old is None or rank.get(row["status"], 0) > rank.get(old["status"], 0):
                rows[cp] = row
    return rows


def load_compat() -> dict[str, str]:
    path = CACHE / "OpenCC" / "data" / "dictionary" / "CJK_Compatibility_Ideographs.txt"
    return {k: v[0] for k, v in read_dict(path).items() if len(k) == 1 and len(v) == 1}


def load_opencc():
    base = CACHE / "OpenCC" / "data" / "dictionary"
    seal_chars = read_dict(base / "SealCharacters.txt")
    seal_variants = read_dict(base / "SealVariants.txt")
    st_chars = read_dict(base / "STCharacters.txt")
    st_phrases = read_dict(base / "STPhrases.txt")

    prefer: dict[str, str] = {}
    for line in read_lines(base / "SealCharacters.txt"):
        m = re.match(r"^# @reverse-prefer:\s*(\S+)\s+(\S+)", line)
        if m:
            prefer[m.group(1)] = cp_hex(ord(m.group(2)))

    # OpenCC mapping deliberately deviates from provisional kSEAL_MCJK at 3D06D.
    deviations = {"3D06D": {"mcjk": "738B", "opencc": "7389", "note": "OpenCC maps U+3D06D (說文 玉) to 玉; kSEAL_MCJK says 王, which collides with U+3D068."}}
    return seal_chars, seal_variants, st_chars, st_phrases, prefer, deviations


def load_zdic():
    """Load the pinned 漢典 (zdic) gap-fill layer from the mirror cache.

    Every metadata file and every fetched fill SVG is verified against
    scripts/zdic-fills.json, and index.csv, provenance/seal.jsonl and the
    manifest fill list are cross-checked against each other. Only the pinned
    fills ever become glyph assets; all other rows only supply the shared-image
    map and source metadata.
    """
    zdic_dir = CACHE / "zdic"
    hint = "Run `npm run data:fetch -- --only=zdic` first."
    manifest = json.loads(ZDIC_MANIFEST.read_text(encoding="utf-8"))
    if not zdic_dir.is_dir():
        sys.exit(f"Missing zdic cache at {zdic_dir}. {hint}")

    for rel, meta in manifest["files"].items():
        path = zdic_dir / rel
        if not path.is_file():
            sys.exit(f"Missing zdic file {path}. {hint}")
        if path.stat().st_size != meta["bytes"] or sha256_file(path) != meta["sha256"]:
            sys.exit(
                f"zdic file {rel} does not match the pinned size/sha256 in "
                f"scripts/zdic-fills.json. {hint}"
            )

    rows: dict[str, dict[str, str]] = {}
    with open(zdic_dir / "glyphs" / "seal" / "index.csv", encoding="utf-8-sig", newline="") as fh:
        for row in csv.DictReader(fh):
            cp = row["codepoint"].strip().upper()
            if not re.fullmatch(r"[0-9A-F]{5}", cp) or cp in rows:
                sys.exit(f"Malformed or duplicate codepoint {row['codepoint']!r} in zdic index.csv")
            if not SEAL_MIN <= int(cp, 16) <= SEAL_MAX:
                sys.exit(f"zdic code point U+{cp} is outside the Seal block")
            if row["file"] != f"{cp}.svg" or not re.fullmatch(r"[0-9a-f]{64}", row["sha256"]):
                sys.exit(f"Unexpected file/sha256 for U+{cp} in zdic index.csv")
            if not (row["source_book"] and row["source_id"] and row["source_url"]):
                sys.exit(f"Incomplete source fields for U+{cp} in zdic index.csv")
            rows[cp] = row

    prov: dict[str, dict] = {}
    zero_url = "https://creativecommons.org/publicdomain/zero/1.0/"
    with open(zdic_dir / "glyphs" / "provenance" / "seal.jsonl", encoding="utf-8") as fh:
        for line in fh:
            if not line.strip():
                continue
            entry = json.loads(line)
            cp = str(entry.get("codepoint", "")).strip().upper()
            if cp in prov:
                sys.exit(f"Duplicate codepoint U+{cp} in zdic provenance/seal.jsonl")
            if entry.get("license") != manifest["license"] or entry.get("license_url") != zero_url:
                sys.exit(f"Unexpected licence for U+{cp} in zdic provenance/seal.jsonl")
            if entry.get("script") != "seal" or entry.get("path") != f"glyphs/seal/{cp}.svg":
                sys.exit(f"Unexpected layer/path for U+{cp} in zdic provenance/seal.jsonl")
            if not re.fullmatch(r"[0-9a-f]{64}", str(entry.get("source_sha256", ""))):
                sys.exit(f"Missing source_sha256 for U+{cp} in zdic provenance/seal.jsonl")
            if not str(entry.get("source_page_url", "")).startswith("https://www.zdic.net/hans/"):
                sys.exit(f"Unexpected source_page_url for U+{cp} in zdic provenance/seal.jsonl")
            if not re.fullmatch(r"\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z", str(entry.get("retrieved_at", ""))):
                sys.exit(f"Unexpected retrieved_at for U+{cp} in zdic provenance/seal.jsonl")
            if not str(entry.get("modifications", "")).startswith("removed "):
                sys.exit(f"Unexpected modifications for U+{cp} in zdic provenance/seal.jsonl")
            prov[cp] = entry

    if set(prov) != set(rows):
        sys.exit("zdic index.csv and provenance/seal.jsonl cover different code points")
    for cp, row in rows.items():
        entry = prov[cp]
        for key in ("source_id", "source_url", "sha256", "source_book", "source_path", "seal_candidates"):
            if str(entry.get(key, "")) != row[key]:
                sys.exit(f"zdic index/provenance disagree on {key} for U+{cp}")

    by_sha: dict[str, list[int]] = collections.defaultdict(list)
    for cp, row in rows.items():
        by_sha[row["sha256"]].append(int(cp, 16))
    for cps in by_sha.values():
        cps.sort()

    fills: dict[str, str] = {}
    for item in manifest["fills"]:
        cp = item["cp"].upper()
        row = rows.get(cp)
        if row is None or row["sha256"] != item["sha256"] or cp in fills:
            sys.exit(f"zdic manifest fill U+{cp} does not match the pinned index")
        svg = zdic_dir / "glyphs" / "seal" / f"{cp}.svg"
        if not svg.is_file() or sha256_file(svg) != item["sha256"]:
            sys.exit(f"zdic SVG glyphs/seal/{cp}.svg is missing or does not match its pinned sha256. {hint}")
        fills[cp] = item["sha256"]

    return {"rows": rows, "prov": prov, "by_sha": by_sha, "fills": fills, "manifest": manifest}


# --------------------------------------------------------------------------
# Data JSON
# --------------------------------------------------------------------------

def build_data():
    seal_props = load_seal_sources()
    seal_chars, seal_variants, st_chars, st_phrases, prefer, deviations = load_opencc()
    compat = load_compat()
    lxgw_cps = load_lxgw_cps()
    glyph_rows = load_glyph_rows()
    zdic = load_zdic()
    approved_path = CACHE / "kaiyuan" / "data" / "approved.csv"
    with open(approved_path, encoding="utf-8-sig", newline="") as fh:
        approved_cps = {r["codepoint"].strip().upper() for r in csv.DictReader(fh)}

    assert len(seal_props) == 11328, len(seal_props)
    assert len(seal_chars) == 11328, len(seal_chars)
    assert len(lxgw_cps) == 165, len(lxgw_cps)

    titles: list[str] = []
    title_idx: dict[str, int] = {}

    identities = []
    glyph_info: dict[str, dict] = {}
    tier_counts = collections.Counter()
    source_counts = collections.Counter()
    zdic_selected: set[str] = set()
    zdic_shared = 0
    zdic_guwen = 0

    for cp_hex_key in sorted(seal_props):
        cp = int(cp_hex_key, 16)
        p = seal_props[cp_hex_key]
        seal_char = chr(cp)
        assert seal_char in seal_chars, f"missing OpenCC SealCharacters entry for U+{cp_hex_key}"

        sources = {}
        for prop, short in (
            ("kSEAL_THXSrc", "thx"),
            ("kSEAL_CCZSrc", "ccz"),
            ("kSEAL_QJZSrc", "qjz"),
            ("kSEAL_DYCSrc", "dyc"),
        ):
            if prop in p:
                sources[short] = p[prop]
                source_counts[short] += 1

        rad_raw = p.get("kSEAL_Rad", "")
        radical = rad_raw.split(" ")[0] if rad_raw else ""
        modern = seal_chars[seal_char][0]
        identity = {
            "cp": cp,
            "modern": modern,
            "rad": radical,
            "sources": sources,
        }
        if cp_hex_key in deviations:
            identity["note"] = deviations[cp_hex_key]["note"]
        identities.append(identity)

        # Glyph tier and provenance. Precedence is strict and a new source never
        # overwrites a higher tier:
        #   lxgw > reviewed Kaiyuan > provisional Kaiyuan > unverified 漢典 > none
        info: dict = {}
        tier = "lxgw" if cp_hex_key in lxgw_cps else None
        row = glyph_rows.get(cp_hex_key)
        if row is not None:
            title = row["commons_title"]
            if title not in title_idx:
                title_idx[title] = len(titles)
                titles.append(title)
            ccz = {
                "status": row["status"],
                "seq": row["sequence"],
                "page": int(row["page"]),
                "side": row["side"],
                "kind": row["kind"],
                "score": float(row["score"]),
                "sim": float(row["similarity"]),
                "juan": row["juan"],
                "t": title_idx[title],
            }
            info["ccz"] = ccz
        if tier is None:
            if row is None:
                tier = "none"
            elif row["status"] == "approved" or cp_hex_key in approved_cps:
                tier = "reviewed"
            else:
                tier = "provisional"
        if tier == "none":
            zrow = zdic["rows"].get(cp_hex_key)
            if zrow is not None:
                zprov = zdic["prov"][cp_hex_key]
                book = zrow["source_book"]
                form = "guwen" if book == "說文古文" else "zhouwen" if book == "說文籀文" else "buci"
                zdic_prov = {
                    "sourceId": zdic["manifest"]["source"],
                    "pageUrl": zprov["source_page_url"],
                    "sourceUrl": zprov["source_url"],
                    "sourceImageId": zprov["source_id"],
                    "sha256": zrow["sha256"],
                    "sourceSha256": zprov["source_sha256"],
                    "capturedAt": zprov["retrieved_at"],
                    "modification": zprov["modifications"],
                    "form": form,
                    "book": book,
                }
                shared = [other for other in zdic["by_sha"][zrow["sha256"]] if other != cp]
                if shared:
                    zdic_prov["sharedWith"] = shared
                info["zdic"] = zdic_prov
                tier = "zdic"
        info["tier"] = tier
        tier_counts[tier] += 1
        if tier == "zdic":
            zdic_selected.add(cp_hex_key)
            if "sharedWith" in info["zdic"]:
                zdic_shared += 1
            if info["zdic"]["form"] == "guwen":
                zdic_guwen += 1
        glyph_info[cp_hex_key] = info

    if zdic_selected != set(zdic["fills"]):
        missing = sorted(set(zdic["fills"]) - zdic_selected)
        extra = sorted(zdic_selected - set(zdic["fills"]))
        sys.exit(
            "zdic gap-fill set differs from scripts/zdic-fills.json "
            f"(pinned {len(zdic['fills'])}, selected {len(zdic_selected)}; "
            f"pinned but not selected: {missing[:10]}, selected but not pinned: {extra[:10]}). "
            "Review the tier change deliberately before updating the manifest."
        )

    # Compact dictionaries: values are space-joined candidate strings.
    def join_values(d: dict[str, list[str]]) -> dict[str, str]:
        return {k: " ".join(v) for k, v in d.items()}

    st_phrases_out = join_values(st_phrases)
    st_chars_out = join_values(st_chars)
    seal_variants_out = join_values(seal_variants)

    max_phrase_len = max(len(k) for k in st_phrases_out)

    meta = {
        "name": "小篆 Atlas",
        "generatedAt": BUILD_DATE,
        "sealUnicodeVersion": "18.0.0",
        "pinned": PINNED,
        "counts": {
            "identities": len(identities),
            "modernEquivalents": len({i["modern"] for i in identities}),
            "sealVariants": len(seal_variants_out),
            "stCharacters": len(st_chars_out),
            "stPhrases": len(st_phrases_out),
            "reversePreferences": len(prefer),
            "compatIdeographs": len(compat),
            "lxgwReviewed": len(lxgw_cps),
            "kaiyuanRows": len(glyph_rows),
            "kaiyuanApproved": len(approved_cps & set(glyph_rows)),
            "zdicRows": len(zdic["rows"]),
            "zdicFills": len(zdic_selected),
            "zdicShared": zdic_shared,
            "zdicGuwen": zdic_guwen,
            "tiers": {t: tier_counts.get(t, 0) for t in ("lxgw", "reviewed", "provisional", "zdic", "none")},
            "attestations": dict(source_counts),
        },
        "maxPhraseLen": max_phrase_len,
        "deviations": deviations,
        "cczTitles": titles,
    }

    DATA_OUT.mkdir(parents=True, exist_ok=True)
    (DATA_OUT / "seal-data.json").write_text(
        lean({"meta": meta, "identities": identities, "sealVariants": seal_variants_out,
              "stChars": st_chars_out, "stPhrases": st_phrases_out, "prefer": prefer,
              "compat": compat}),
        encoding="utf-8",
    )
    (DATA_OUT / "glyphs.json").write_text(lean({"titles": titles, "glyphs": glyph_info}), encoding="utf-8")

    print("identities:", len(identities))
    print("tiers:", {t: tier_counts.get(t, 0) for t in ("lxgw", "reviewed", "provisional", "zdic", "none")})
    print("zdic rows:", len(zdic["rows"]), "fills:", len(zdic_selected), "shared:", zdic_shared, "guwen:", zdic_guwen)
    print("ccz titles:", len(titles))
    print("dict sizes:", {k: len(v) for k, v in (("stPhrases", st_phrases_out), ("stChars", st_chars_out), ("sealVariants", seal_variants_out))})
    print("max phrase len:", max_phrase_len)
    modern_by_cp = {cp_hex_key: identity["modern"] for cp_hex_key, identity in zip(sorted(seal_props), identities)}
    return set(approved_cps), glyph_rows, lxgw_cps, zdic["fills"], modern_by_cp


# --------------------------------------------------------------------------
# Fonts
# --------------------------------------------------------------------------

def svg_paths(svg_file: Path) -> list[str]:
    text = svg_file.read_text(encoding="utf-8")
    return re.findall(r"<path[^>]*\bd=\"([^\"]+)\"", text)


def glyph_from_svg(svg_file: Path):
    pen = TTGlyphPen(None)
    # Trace coordinates are y-up font coordinates stored in an SVG with a flipped viewBox.
    # Convert the cubic curves to TrueType quadratics (max error 0.8 font units).
    transform = TransformPen(Cu2QuPen(RoundingPen(pen), max_err=0.8), (1, 0, 0, -1, 0, 0))
    for d in svg_paths(svg_file):
        parse_path(d, transform)
    return pen.glyph()


def notdef_glyph():
    pen = TTGlyphPen(None)
    pen.moveTo((50, 0))
    pen.lineTo((50, 700))
    pen.lineTo((550, 700))
    pen.lineTo((550, 0))
    pen.closePath()
    pen.moveTo((100, 50))
    pen.lineTo((100, 650))
    pen.lineTo((500, 650))
    pen.lineTo((500, 50))
    pen.closePath()
    return pen.glyph()


def save_woff2(font, out_file: Path, quality: int):
    """Save a TTFont as WOFF2 with a configurable Brotli quality.

    fontTools hard-codes Brotli quality 11, which is impractically slow on the
    9,600-glyph provisional font. Quality 9 builds in a fraction of the time
    with a near-identical file size.
    """
    from fontTools.ttLib import woff2

    original = woff2.brotli.compress
    woff2.brotli.compress = lambda data, mode=0, **kw: original(data, mode=mode, quality=quality)
    try:
        font.flavor = "woff2"
        font.save(str(out_file))
    finally:
        woff2.brotli.compress = original


def make_font(
    glyph_map: dict[str, object],
    out_file: Path,
    family: str,
    copyright_text: str,
    description: str,
    license_info_url: str = "https://openfontlicense.org",
):
    """glyph_map: uppercase hex code point -> TTGlyph object."""
    cps = sorted((int(k, 16) for k in glyph_map))
    glyph_order = [".notdef"] + [f"uni{cp:05X}" for cp in cps]
    cmap = {cp: f"uni{cp:05X}" for cp in cps}
    glyphs = {".notdef": notdef_glyph()}
    for cp in cps:
        glyphs[f"uni{cp:05X}"] = glyph_map[f"{cp:05X}"]

    fb = FontBuilder(UPM, isTTF=True)
    fb.setupGlyphOrder(glyph_order)
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(glyphs)
    glyf = fb.font["glyf"]
    metrics = {}
    for name, glyph in glyphs.items():
        glyph.recalcBounds(glyf)
        metrics[name] = (UPM, glyph.xMin)
    fb.setupHorizontalMetrics(metrics)
    fb.setupHorizontalHeader(ascent=880, descent=-120)
    ps_name = family.replace(" ", "") + "-Regular"
    fb.setupNameTable({
        "familyName": family,
        "styleName": "Regular",
        "uniqueFontIdentifier": f"SealAtlas:{family}:{len(cps)}glyphs:{BUILD_DATE}",
        "fullName": f"{family} Regular",
        "psName": ps_name,
        "version": "Version 1.000",
        "copyright": copyright_text,
        "licenseDescription": description,
        "licenseInfoURL": license_info_url,
        "manufacturer": "Seal Atlas project (derived web font)",
    })
    fb.setupOS2(
        sTypoAscender=880,
        sTypoDescender=-120,
        sTypoLineGap=0,
        usWinAscent=880,
        usWinDescent=120,
        sxHeight=500,
        sCapHeight=760,
        usWeightClass=400,
        usWidthClass=5,
        fsType=0,
        achVendID="SEAL",
    )
    fb.setupPost()
    # Fixed head timestamps (fontTools uses seconds since 1904-01-01) so
    # repeated builds are byte-for-byte reproducible.
    fixed_timestamp = calendar.timegm((2026, 12, 25, 0, 0, 0)) + 0x7C259DC0
    fb.font["head"].created = fixed_timestamp
    fb.font["head"].modified = fixed_timestamp
    out_file.parent.mkdir(parents=True, exist_ok=True)
    print(f"  {out_file.name}: compressing WOFF2 ...", flush=True)
    save_woff2(fb.font, out_file, int(os.environ.get("SEAL_BROTLI_QUALITY", "9")))
    print(f"font {out_file.name}: {len(cps)} glyphs, {out_file.stat().st_size / 1024:.0f} KiB", flush=True)


def load_preset_chars() -> set[str]:
    """Every character appearing in the bundled example texts in presets.ts."""
    text = PRESETS_FILE.read_text(encoding="utf-8")
    chars: set[str] = set()
    for match in re.finditer(r'text:\s*("(?:[^"\\]|\\.)*")', text):
        chars.update(json.loads(match.group(1)))
    if not chars:
        sys.exit(f"No preset texts found in {PRESETS_FILE}")
    return chars


def compute_frequency_weights(modern_values) -> collections.Counter:
    """Deterministic frequency proxy derived only from the pinned OpenCC tables.

    This is not a corpus frequency list: it ranks modern referents by how often
    they appear as keys/candidates in the bundled OpenCC dictionaries, with
    higher weight for single-character mappings. The starter chunk keeps common
    referents together so typical short inputs fetch one small font file.
    """
    base = CACHE / "OpenCC" / "data" / "dictionary"
    weights: collections.Counter = collections.Counter()

    for key, candidates in read_dict(base / "STPhrases.txt").items():
        for ch in key:
            weights[ch] += 1
        for candidate in candidates:
            if len(candidate) == len(key):
                for ch in candidate:
                    weights[ch] += 1

    for key, candidates in read_dict(base / "STCharacters.txt").items():
        for ch in key:
            weights[ch] += 10
        for candidate in candidates:
            for ch in candidate:
                weights[ch] += 10

    for candidates in read_dict(base / "SealVariants.txt").values():
        for candidate in candidates:
            for ch in candidate:
                weights[ch] += 2

    for modern in modern_values:
        weights[modern] += 1
    return weights


def partition_chunks(
    cps: list[str],
    modern_by_cp: dict[str, str],
    weights: collections.Counter,
    preset_chars: set[str],
) -> list[list[str]]:
    """Starter chunk + sorted 128-glyph remainder chunks.

    The starter chunk contains every glyph whose modern referent appears in a
    bundled preset, plus those for the tier's top 128 modern referents by the
    deterministic OpenCC-derived score. Ties break by code point.
    """
    tier_cps = sorted(cps)
    moderns = sorted({modern_by_cp[cp] for cp in tier_cps})
    top_referents = set(
        sorted(moderns, key=lambda modern: (-weights.get(modern, 0), ord(modern), modern))[
            :STARTER_REFERENT_LIMIT
        ]
    )
    starter = [
        cp
        for cp in tier_cps
        if modern_by_cp[cp] in preset_chars or modern_by_cp[cp] in top_referents
    ]
    starter_set = set(starter)
    remainder = [cp for cp in tier_cps if cp not in starter_set]
    chunks = [starter] if starter else []
    chunks.extend(
        remainder[i : i + FONT_CHUNK_SIZE] for i in range(0, len(remainder), FONT_CHUNK_SIZE)
    )
    return chunks


def css_unicode_range(cps) -> str:
    """Format sorted/unsorted code point hex strings as a CSS unicode-range."""
    values = sorted(int(cp, 16) for cp in cps)
    if not values:
        sys.exit("Cannot emit a font chunk with no code points")

    parts: list[str] = []
    start = previous = values[0]
    for value in values[1:]:
        if value == previous + 1:
            previous = value
            continue
        parts.append(f"U+{start:05X}" if start == previous else f"U+{start:05X}-{previous:05X}")
        start = previous = value
    parts.append(f"U+{start:05X}" if start == previous else f"U+{start:05X}-{previous:05X}")
    return ", ".join(parts)


def write_font_manifest(tier_chunks: dict[str, list[dict]]):
    """Write the runtime chunk manifest and generated @font-face stylesheet."""
    manifest = {
        "version": 1,
        "chunkSize": FONT_CHUNK_SIZE,
        "tiers": {},
    }
    css: list[str] = [
        "/* Generated by scripts/build_assets.py. Do not edit by hand. */",
    ]
    for tier in ("lxgw", "reviewed", "provisional", "zdic"):
        chunks = tier_chunks[tier]
        family = TIER_FAMILIES[tier]
        entries = []
        for chunk in chunks:
            range_text = css_unicode_range(chunk["cps"])
            entries.append(
                {
                    "file": chunk["file"],
                    "unicodeRange": range_text,
                    "glyphCount": len(chunk["cps"]),
                }
            )
            css.extend(
                [
                    "@font-face {",
                    f'  font-family: "{family}";',
                    f'  src: url("/fonts/{chunk["file"]}") format("woff2");',
                    "  font-weight: 400;",
                    "  font-style: normal;",
                    "  font-display: block;",
                    f"  unicode-range: {range_text};",
                    "}",
                ]
            )
        manifest["tiers"][tier] = {"family": family, "chunks": entries}
    FONT_CHUNKS_OUT.parent.mkdir(parents=True, exist_ok=True)
    FONT_CHUNKS_OUT.write_text(lean(manifest) + "\n", encoding="utf-8")
    FONT_FACES_OUT.write_text("\n".join(css) + "\n", encoding="utf-8", newline="\n")


def build_lxgw_subset(lxgw_cps: set[str]):
    src = CACHE / "LxgwSeal" / "TTF" / "LXGWSeal-Regular.ttf"
    out = FONT_OUT / "lxgw-seal-web.woff2"
    options = subset.Options()
    options.flavor = "woff2"
    options.name_IDs = ["*"]
    options.name_legacy = True
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.recommended_glyphs = True
    options.glyph_names = False
    options.layout_features = ["*"]
    font = subset.load_font(str(src), options)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=[int(cp, 16) for cp in lxgw_cps])
    subsetter.subset(font)
    out.parent.mkdir(parents=True, exist_ok=True)
    subset.save_font(font, str(out), options)
    print(f"font {out.name}: {len(lxgw_cps)} glyphs, {out.stat().st_size / 1024:.0f} KiB")
    return [{"file": out.name, "cps": sorted(lxgw_cps)}]


def _glyph_chunk(cps: list[str]) -> list[tuple[str, object]]:
    src_dir = CACHE / "kaiyuan" / "glyphs"
    return [(cp, glyph_from_svg(src_dir / f"u{cp}.svg")) for cp in cps]


def build_kaiyuan_fonts(
    glyph_rows: dict[str, dict[str, str]],
    modern_by_cp: dict[str, str],
    weights: collections.Counter,
    preset_chars: set[str],
):
    lxgw_cps = load_lxgw_cps()
    reviewed = {cp: row for cp, row in glyph_rows.items() if row["status"] == "approved" and cp not in lxgw_cps}
    provisional = {cp: row for cp, row in glyph_rows.items() if row["status"] in ("aligned", "manual") and cp not in lxgw_cps}

    def build(
        group: dict[str, dict[str, str]],
        base_name: str,
        stem: str,
        family: str,
        label: str,
    ):
        cps = sorted(group)
        workers = max(1, min(8, os.cpu_count() or 1))
        glyphs: dict[str, object] = {}
        if workers == 1 or len(cps) < 64:
            for cp in cps:
                glyphs[cp] = glyph_from_svg(CACHE / "kaiyuan" / "glyphs" / f"u{cp}.svg")
        else:
            from concurrent.futures import ProcessPoolExecutor
            chunk_size = 128
            chunks = [cps[i:i + chunk_size] for i in range(0, len(cps), chunk_size)]
            done = 0
            with ProcessPoolExecutor(max_workers=workers) as pool:
                for result in pool.map(_glyph_chunk, chunks):
                    for cp, glyph in result:
                        glyphs[cp] = glyph
                    done += len(result)
                    if done % 1024 < chunk_size or done == len(cps):
                        print(f"  {base_name}: converted {done}/{len(cps)} SVG traces", flush=True)

        parts = partition_chunks(cps, modern_by_cp, weights, preset_chars)
        records = []
        for index, part in enumerate(parts):
            out_name = base_name if index == 0 else f"{stem}.part-{index:03d}.woff2"
            print(
                f"  {out_name}: building font tables ({len(part)} glyphs, part {index + 1}/{len(parts)})",
                flush=True,
            )
            make_font(
                {cp: glyphs[cp] for cp in part},
                FONT_OUT / out_name,
                family,
                "Copyright (c) 2026 Kaiyuan Small Seal Font Contributors (https://github.com/frankslin/kaiyuan-small-seal-font). Derived web font generated by Seal Atlas.",
                f"{label} glyphs traced from public-domain Chen Changzhi (陳昌治) woodblock scans of 說文解字. Licensed under the SIL Open Font License, Version 1.1.",
            )
            records.append({"file": out_name, "cps": part})
        return records

    return {
        "reviewed": build(
            reviewed,
            "seal-atlas-reviewed.woff2",
            "seal-atlas-reviewed",
            "Seal Atlas Reviewed",
            "Manually approved",
        ),
        "provisional": build(
            provisional,
            "seal-atlas-provisional.woff2",
            "seal-atlas-provisional",
            "Seal Atlas Provisional",
            "Auto-aligned, not manually approved",
        ),
    }


def glyph_from_zdic_svg(svg_file: Path):
    """Convert a 漢典 gap-fill SVG (y-down, 400×400 viewBox) to a font glyph.

    The source drawings use y-down coordinates in ``viewBox="0 0 400 400"``.
    Map them onto the shared seal em box (x 0..1000, y -120..880):
    x' = 2.5x, y' = 880 - 2.5y, i.e. the affine transform
    (2.5, 0, 0, -2.5, 0, 880).
    """
    pen = TTGlyphPen(None)
    transform = TransformPen(Cu2QuPen(RoundingPen(pen), max_err=0.8), (2.5, 0, 0, -2.5, 0, 880))
    for d in svg_paths(svg_file):
        parse_path(d, transform)
    return pen.glyph()


def build_zdic_font(fills: dict[str, str]):
    src_dir = CACHE / "zdic" / "glyphs" / "seal"
    glyphs: dict[str, object] = {}
    for cp in sorted(fills):
        svg = src_dir / f"{cp}.svg"
        if not svg.is_file() or sha256_file(svg) != fills[cp]:
            sys.exit(f"zdic SVG {svg} is missing or changed. Run `npm run data:fetch -- --only=zdic` first.")
        glyphs[cp] = glyph_from_zdic_svg(svg)
    make_font(
        glyphs,
        FONT_OUT / "seal-atlas-zdic.woff2",
        "Seal Atlas Zdic",
        "Public domain (CC0 1.0). Glyphs from 漢典 (zdic.net) seal-script SVGs mirrored by changweihua/hanzi-glyphs-svg; derived web font generated by Seal Atlas.",
        "Unverified 漢典 (zdic.net) gap-fill glyphs, dedicated to the public domain under CC0 1.0.",
        license_info_url="https://creativecommons.org/publicdomain/zero/1.0/",
    )
    return [{"file": "seal-atlas-zdic.woff2", "cps": sorted(fills)}]


# --------------------------------------------------------------------------
# Licences
# --------------------------------------------------------------------------

OFL_TEMPLATE_SHA256 = "1d361a8f8e8ce6e68457dcd93fb56e162e6baa3bbb7e7573a290d44399f6b57e"
OFL_MARKER = "This Font Software is licensed under the SIL Open Font License, Version 1.1."


def compose_kaiyuan_ofl() -> str:
    """Official SIL OFL 1.1 body + upstream copyright line + Seal Atlas addendum.

    The upstream Kaiyuan OFL.txt (5,422 B, pinned cache) is a non-official
    rewrite that lacks mandatory OFL sections, so it is not copied. The
    official template in scripts/templates/OFL-1.1.txt supplies the licence
    body verbatim; only its placeholder copyright lines are replaced with the
    upstream copyright line.
    """
    template_bytes = (TEMPLATE_DIR / "OFL-1.1.txt").read_bytes()
    template_sha = hashlib.sha256(template_bytes).hexdigest()
    if template_sha != OFL_TEMPLATE_SHA256:
        sys.exit(
            f"scripts/templates/OFL-1.1.txt sha256 {template_sha} does not match the "
            f"official OFL 1.1 text {OFL_TEMPLATE_SHA256}."
        )
    official = template_bytes.decode("utf-8")
    if official.count(OFL_MARKER) != 1:
        sys.exit("scripts/templates/OFL-1.1.txt does not contain exactly one licence marker.")
    body = official[official.index(OFL_MARKER):]

    upstream = (CACHE / "kaiyuan" / "OFL.txt").read_text(encoding="utf-8").replace("\r\n", "\n")
    copyright_block = upstream.split("\n\n", 1)[0].strip()
    if not copyright_block.startswith("Copyright (c)") or "\n\n" in copyright_block:
        sys.exit("Unexpected header in the pinned Kaiyuan OFL.txt; cannot extract the upstream copyright line.")

    addendum = (TEMPLATE_DIR / "Kaiyuan-OFL-note.txt").read_text(encoding="utf-8").replace("{sha256}", template_sha)
    return f"{copyright_block}\n\n{body}\n{addendum}"


def copy_licenses():
    LICENSE_OUT.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(CACHE / "LxgwSeal" / "OFL.txt", LICENSE_OUT / "LXGWSeal-OFL.txt")
    (LICENSE_OUT / "Kaiyuan-OFL.txt").write_text(compose_kaiyuan_ofl(), encoding="utf-8", newline="\n")
    shutil.copyfile(TEMPLATE_DIR / "Zdic-CC0.txt", LICENSE_OUT / "Zdic-CC0.txt")
    shutil.copyfile(CACHE / "OpenCC" / "LICENSE", LICENSE_OUT / "OpenCC-LICENSE.txt")
    unicode_license = CACHE / "kaiyuan" / "third_party" / "unicode" / "ucd" / "LICENSE.txt"
    if unicode_license.exists():
        shutil.copyfile(unicode_license, LICENSE_OUT / "Unicode-LICENSE-v3.txt")
    else:
        import urllib.request
        urllib.request.urlretrieve("https://www.unicode.org/license.txt", LICENSE_OUT / "Unicode-LICENSE-v3.txt")


def main():
    if not CACHE.exists():
        sys.exit(f"Missing source cache at {CACHE}. Run `npm run data:fetch` first.")
    DATA_OUT.mkdir(parents=True, exist_ok=True)
    approved, glyph_rows, lxgw_cps, zdic_fills, modern_by_cp = build_data()
    print("approved rows:", len(approved))
    if "--data-only" in sys.argv:
        return

    # Remove previously generated chunk files so a changed partition cannot
    # leave stale WOFF2 assets referenced by neither CSS nor manifest.
    for stale in list(FONT_OUT.glob("seal-atlas-reviewed*.woff2")) + list(
        FONT_OUT.glob("seal-atlas-provisional*.woff2")
    ):
        stale.unlink()

    weights = compute_frequency_weights(modern_by_cp.values())
    preset_chars = load_preset_chars()
    tier_chunks: dict[str, list[dict]] = {}
    tier_chunks["lxgw"] = build_lxgw_subset(lxgw_cps)
    tier_chunks.update(build_kaiyuan_fonts(glyph_rows, modern_by_cp, weights, preset_chars))
    tier_chunks["zdic"] = build_zdic_font(zdic_fills)
    write_font_manifest(tier_chunks)
    copy_licenses()
    for f in sorted(FONT_OUT.glob("*.woff2")):
        print(f.name, f.stat().st_size, sha256_file(f)[:16])


if __name__ == "__main__":
    main()
