#!/usr/bin/env python3
"""Resize masthead glyphs and build per-article social cards.

Run from the repo root. Writes WebP glyphs, src/data/articles.json,
and public/og/ PNG cards. No extra packages: Pillow only.

  python3 scripts/build-chrome-assets.py              full run
  python3 scripts/build-chrome-assets.py --cards      redraw every og card and
                                                      the icons, catalog untouched
  python3 scripts/build-chrome-assets.py --og SLUG..  only redraw the og cards
                                                      for those catalog slugs
                                                      from src/data/articles.json
"""

from __future__ import annotations

import json
import os
import re
import subprocess
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
LANDING = ROOT / "public" / "landing"
DATA = ROOT / "src" / "data" / "articles.json"
OG = ROOT / "public" / "og"

# Hub doors display at 36px. Section h1 glyphs are about the same.
# 72px tall is 2x. The caliper on a section title is about 41px, so 82px.
GLYPHS = {
    "hub-brain-overhead.png": 72,
    "hub-economics.png": 72,
    "hub-risk.png": 72,
    "tools-caliper.png": 82,
}

# Archivo, the site's one typeface (OFL, see public/fonts/OFL-Archivo.txt).
ARCHIVO = ROOT / "scripts" / "fonts" / "Archivo-latin.ttf"

INK = (11, 38, 33)
PAPER = (243, 246, 245)
GREEN = (14, 74, 60)
LILAC = (201, 194, 250)
VIOLET = (167, 156, 245)
ORANGE = (255, 90, 31)

# ground, text, and the three bars of the mark on that ground
CARD_LOOK = {
    "economics": (GREEN, (255, 255, 255), ((255, 255, 255), LILAC, ORANGE)),
    "ai": (LILAC, INK, (INK, (255, 255, 255), INK)),
    "risk": (ORANGE, (28, 10, 2), ((28, 10, 2), (255, 255, 255), (28, 10, 2))),
}
PLAIN_LOOK = (PAPER, INK, (GREEN, VIOLET, ORANGE))


# Watch-list briefs (the locked brief format in AGENTS.md). Each keeps the URL
# of the essay it replaced. Title and description come from the page's
# const title and const subhead; the date is the brief's publish day, locked so
# a later rebuild does not use a commit day; minutes is the rendered reading
# time, because most of a brief's words are computed at build time.
BRIEFS = {
    "src/pages/risk/when-force-majeure-hits-the-ai-build-out.astro": ("2026-10-05", 3),
    "src/pages/risk/six-percent-that-stays.astro": ("2026-10-05", 2),
    "src/pages/risk/when-the-spender-runs-the-printer.astro": ("2026-10-05", 3),
    "src/pages/risk/oil-and-the-100-line.astro": ("2026-10-05", 2),
    "src/pages/risk/quantum-computers-and-encryption.astro": ("2026-12-26", 12),
    "src/pages/economics/jobs-print-was-strong-mix-is-the-story.astro": ("2026-10-05", 3),
    "src/pages/economics/still-1998-not-1999.astro": ("2026-10-05", 3),
}

# Rendered reading time for pages whose words partly live in frontmatter data
# (digest cards), which readingMinutes() in src/lib/site.ts cannot see.
MINUTES = {
}



def page_const(path: Path, name: str) -> str:
    match = re.search(rf"const {name} = '((?:[^'\\]|\\.)*)'", path.read_text())
    if not match:
        raise SystemExit(f"no const {name} in {path}")
    return match.group(1).replace("\\'", "'")


def git_date(path: Path) -> str:
    out = subprocess.check_output(
        ["git", "log", "--follow", "--diff-filter=A", "--format=%aI", "--", str(path)],
        cwd=ROOT,
        text=True,
    )
    lines = [line for line in out.splitlines() if line.strip()]
    if not lines:
        raise SystemExit(f"no git date for {path}")
    return lines[-1][:10]


def href_to_file(href: str) -> Path | None:
    rel = href.strip("/")
    direct = ROOT / "src" / "pages" / f"{rel}.astro"
    nested = ROOT / "src" / "pages" / rel / "index.astro"
    if direct.exists():
        return direct
    if nested.exists():
        return nested
    return None


def frontmatter(path: Path) -> str:
    text = path.read_text()
    parts = text.split("---", 2)
    if len(parts) < 3:
        return ""
    return parts[1]


def pick(match: re.Match[str]) -> str:
    return next(group for group in match.groups() if group is not None)


def rows_from(path: Path, var: str = "rows") -> list[dict]:
    text = path.read_text()
    block_match = re.search(rf"const {var}\s*=\s*\[(.*?)\]\s*;", text, re.S)
    if block_match:
        block = block_match.group(1)
    else:
        block = frontmatter(path)
    hrefs = re.findall(r"href:\s*'([^']+)'", block)
    titles = [pick(m) for m in re.finditer(r"title:\s*'([^']*)'|title:\s*\"([^\"]*)\"", block)]
    deks = [pick(m) for m in re.finditer(r"dek:\s*'([^']*)'|dek:\s*\"([^\"]*)\"", block)]
    notes = [pick(m) for m in re.finditer(r"note:\s*'([^']*)'|note:\s*\"([^\"]*)\"", block)]
    descriptions = deks if len(deks) == len(hrefs) else deks + notes
    if not (len(hrefs) == len(titles) == len(descriptions)):
        raise SystemExit(f"row mismatch in {path}: {len(hrefs)} {len(titles)} {len(descriptions)}")
    return [{"href": h, "title": t, "description": d} for h, t, d in zip(hrefs, titles, descriptions)]


def expand(row: dict) -> list[dict]:
    target = href_to_file(row["href"])
    if target is None:
        raise SystemExit(f"missing page for {row['href']}")
    if target.name == "index.astro":
        return rows_from(target)
    return [row]


def article_from(row: dict, section: str, series: str, crumbs: list[dict]) -> dict:
    target = href_to_file(row["href"])
    if target is None or target.name == "index.astro":
        raise SystemExit(f"not an article: {row['href']}")
    rel = str(target.relative_to(ROOT))
    minutes = None
    if rel in BRIEFS:
        date, minutes = BRIEFS[rel]
        row = {**row, "title": page_const(target, "title"), "description": page_const(target, "subhead")}
    elif target.name == "what-an-agent-swarm-is.astro":
        # Explainer date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-09-27"
    elif target.name == "glossary.astro":
        # Glossary card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-09-28"
    elif target.name == "terafab.astro":
        # Hardware pack date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-09-13"
    elif target.name == "memphis-colossus.astro":
        # Hardware pack date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-09-13"
    elif target.name in {
        "mtia.astro",
        "blackwell.astro",
        "rubin.astro",
        "instinct.astro",
        "meta.astro",
        "prometheus.astro",
        "hyperion.astro",
        "eagle-mountain.astro",
        "meta-nuclear.astro",
    }:
        # Hardware pack date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-10-04"
    elif target.name == "gpt-6.1-sol.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-09-29"
    elif target.name == "dots.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-09-29"
    elif target.name == "gemini-4-carbon.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-10-28"
    elif target.name == "gpt-6.1-terra.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-10-26"
    elif target.name == "gpt-6-cyber.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-11-05"
    elif target.name == "gemini-omni-1-2-flash.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-11-05"
    elif target.name == "claude-haiku-5-5.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-10-07"
    elif target.name == "claude-fable-5-2.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-11-09"
    elif target.name == "claude-mythos-5-2.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-11-09"
    elif target.name == "gemini-4-hydrogen.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-11-12"
    elif target.name in {"gpt-6-2-astra.astro", "gpt-6-2-sol.astro"}:
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-11-17"
    elif target.name == "gemini-4-neon.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-11-18"
    elif target.name in {"claude-opus-5-6.astro", "claude-sonnet-5-6.astro", "gpt-ada.astro", "beam-2-0-base.astro"}:
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-12-21"
    elif target.name == "gpt-6-intelligent-ui.astro":
        # Model card date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-10-08"
    elif target.name == "ironwood.astro":
        # Chip page date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-10-08"
    elif target.name in {"trainium.astro", "maia.astro", "cerebras-wse.astro", "ascend.astro"}:
        # Chip page date is locked. A later catalog rebuild must not use the commit day.
        date = "2026-10-09"
    else:
        date = git_date(target)
    if minutes is None and rel in MINUTES:
        minutes = MINUTES[rel]
    href = row["href"] if row["href"].endswith("/") else row["href"] + "/"
    slug = href.strip("/").replace("/", "-")
    item = {
        "href": href,
        "title": row["title"],
        "description": row["description"],
        "date": date,
        "section": section,
        "series": series,
        "crumbs": crumbs,
        "file": rel,
        "slug": slug,
    }
    if minutes is not None:
        item["minutes"] = minutes
    return item


def build_catalog_real() -> list[dict]:
    items: list[dict] = []
    econ_crumbs = [{"href": "/economics/", "label": "Economics"}]
    for row in rows_from(ROOT / "src/pages/economics.astro"):
        items.append(article_from(row, "economics", "economics", econ_crumbs))

    # /risk/ cards come from src/data/risk-cards.json; title and dek come from each page.
    risk_crumbs = [{"href": "/risk/", "label": "Risk"}]
    for record in json.loads((ROOT / "src" / "data" / "risk-cards.json").read_text()):
        href = record["slug"] if record["slug"].endswith("/") else record["slug"] + "/"
        target = href_to_file(href)
        if target is None:
            raise SystemExit(f"missing page for {href}")
        row = {"href": href, "title": page_const(target, "title"), "description": page_const(target, "subhead")}
        items.append(article_from(row, "risk", "risk", risk_crumbs))

    ai_crumbs = [{"href": "/ai/", "label": "A.I."}]
    dives = [
        {
            "href": "/ai/glossary/",
            "title": "AI glossary",
            "description": "Twenty plain terms for models, serving, and agents on this site",
        },
        {
            "href": "/ai/swarms/what-an-agent-swarm-is/",
            "title": "What an agent swarm is, and what 10,000 of them can do",
            "description": "Two swarms, two breakthroughs, every metric on the table.",
        },
        {
            "href": "/ai/models/typesafe/jev/",
            "title": "Jev",
            "description": "Typed decisions for software, not a chat flagship.",
        },
    ]
    for row in dives:
        crumbs = ai_crumbs
        if row["href"].endswith("/jev/"):
            crumbs = ai_crumbs + [{"href": "/ai/models/typesafe/", "label": "TypeSafe"}]
        if row["href"].startswith("/ai/swarms/"):
            crumbs = ai_crumbs + [{"href": "/ai/swarms/", "label": "Agent swarms"}]
        items.append(article_from(row, "ai", "ai-dive", crumbs))

    labs = [
        ("anthropic", "Anthropic", "/ai/models/anthropic/", "src/pages/ai/models/anthropic/index.astro"),
        ("openai", "OpenAI", "/ai/models/openai/", "src/pages/ai/models/openai/index.astro"),
        ("xai", "xAI", "/ai/models/xai/", "src/pages/ai/models/xai/index.astro"),
        ("google", "Google", "/ai/models/google/", "src/pages/ai/models/google/index.astro"),
        ("meta", "Meta", "/ai/models/meta/", "src/pages/ai/models/meta/index.astro"),
        ("deepseek", "DeepSeek", "/ai/models/deepseek/", "src/pages/ai/models/deepseek/index.astro"),
        ("reflection", "Reflection", "/ai/models/reflection/", "src/pages/ai/models/reflection/index.astro"),
        ("open-weight", "Open weight", "/ai/models/open-weight/", "src/pages/ai/models/open-weight/index.astro"),
    ]
    for series, label, href, index in labs:
        crumbs = [{"href": "/ai/", "label": "A.I."}, {"href": href, "label": label}]
        rows: list[dict] = []
        for row in rows_from(ROOT / index):
            rows.extend(expand(row))
        for row in rows:
            items.append(article_from(row, "ai", f"ai-{series}", crumbs))

    hw_crumbs = ai_crumbs + [{"href": "/ai/hardware/", "label": "Hardware"}]
    # Chip cards are families. Meta's buy is one stack page. Terafab is the factory.
    # The fabric card links to the campus page, so it is not a second essay.
    hardware_rows = [
        {
            "href": "/ai/hardware/chips/terafab/",
            "title": "Terafab",
            "description": "Chip fab. SpaceX and Tesla. Phase 1 is $16.8B.",
        },
        {
            "href": "/ai/hardware/data-centers/memphis-colossus/",
            "title": "Memphis / Colossus",
            "description": "Training campus in Memphis. 170 PB/s memory bandwidth and 2.8 Tb/s per server.",
        },
        {
            "href": "/ai/hardware/chips/mtia/",
            "title": "MTIA",
            "description": "MTIA 300, 400, 450, and 500. The 300 is in production with 216 GB HBM3E. The 400 is a 72-accelerator rack. Compute FLOPS from the 300 to the 500 is 25x.",
        },
        {
            "href": "/ai/hardware/chips/blackwell/",
            "title": "Blackwell",
            "description": "GB300 NVL72 is 72 Blackwell Ultra GPUs and 36 Grace CPUs, with 20 TB of GPU memory, 130 TB/s NVLink, and 1,440 PFLOPS of FP4 Tensor Core with sparsity.",
        },
        {
            "href": "/ai/hardware/chips/rubin/",
            "title": "Rubin",
            "description": "The Rubin GPU is 50 PFLOPS of NVFP4 inference and 288 GB of HBM4. Vera Rubin NVL72 is 72 Rubin GPUs and 36 Vera CPUs.",
        },
        {
            "href": "/ai/hardware/chips/instinct/",
            "title": "Instinct",
            "description": "The custom Instinct GPU is based on the MI450 architecture, with Venice EPYC CPUs, ROCm, and Helios. MI300 and MI350 are the series Meta already runs.",
        },
        {
            "href": "/ai/hardware/chips/meta/",
            "title": "Meta stack",
            "description": "Meta's stack is MTIA, a Broadcom 2nm accelerator through 2029, millions of Nvidia Blackwell and Rubin GPUs, and up to 6 gigawatts of AMD Instinct.",
        },
        {
            "href": "/ai/hardware/data-centers/prometheus/",
            "title": "Prometheus",
            "description": "New Albany, Ohio. Over 1 gigawatt and tens of thousands of graphics chips once complete.",
        },
        {
            "href": "/ai/hardware/data-centers/hyperion/",
            "title": "Hyperion",
            "description": "Richland Parish, Louisiana. 5 gigawatts and more than $50 billion.",
        },
        {
            "href": "/ai/hardware/data-centers/eagle-mountain/",
            "title": "Eagle Mountain",
            "description": "Utah. Raised to more than $3 billion on 14 September 2026.",
        },
        {
            "href": "/ai/hardware/power/meta-nuclear/",
            "title": "Meta nuclear package",
            "description": "Up to 6.6 gigawatts by 2035.",
        },
    ]
    theme_crumbs = {
        "chips": {"href": "/ai/hardware/chips/", "label": "Chips"},
        "data-centers": {"href": "/ai/hardware/data-centers/", "label": "Data centers"},
        "power": {"href": "/ai/hardware/power/", "label": "Power"},
    }
    for row in hardware_rows:
        theme = next(name for name in theme_crumbs if f"/{name}/" in row["href"])
        items.append(article_from(row, "ai", "ai-hardware", hw_crumbs + [theme_crumbs[theme]]))

    opinion_crumbs = [{"href": "/opinions/", "label": "Opinions"}]
    opinion_rows = json.loads((ROOT / "src" / "data" / "opinions.json").read_text())
    for row in opinion_rows:
        target = href_to_file(row["href"])
        if target is None or target.name == "index.astro":
            continue
        items.append(
            article_from(
                {
                    "href": row["href"],
                    "title": row["title"],
                    "description": row["dek"],
                },
                "opinions",
                "opinions",
                opinion_crumbs,
            )
        )
    return items


def resize_glyphs() -> dict[str, dict[str, int]]:
    sizes: dict[str, dict[str, int]] = {}
    for name, height in GLYPHS.items():
        src = LANDING / name
        if not src.exists():
            # Already converted on an earlier run; the source PNG is gone.
            continue
        image = Image.open(src).convert("RGBA")
        width = max(1, round(image.width * (height / image.height)))
        resized = image.resize((width, height), Image.Resampling.LANCZOS)
        dest = src.with_suffix(".webp")
        resized.save(dest, "WEBP", quality=82, method=6)
        sizes[name] = {"width": width, "height": height, "bytes": dest.stat().st_size}
        src.unlink()
    return sizes


def font(size: int, weight: int = 640, width: int = 110) -> ImageFont.FreeTypeFont:
    face = ImageFont.truetype(str(ARCHIVO), size=size)
    face.set_variation_by_axes([weight, width])
    return face


def wrap(draw: ImageDraw.ImageDraw, text: str, face: ImageFont.FreeTypeFont, max_w: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    current = ""
    for word in words:
        trial = word if not current else f"{current} {word}"
        if draw.textlength(trial, font=face) <= max_w:
            current = trial
        else:
            if current:
                lines.append(current)
            current = word
    if current:
        lines.append(current)
    return lines


def fit_title(draw: ImageDraw.ImageDraw, text: str, max_w: int, max_lines: int) -> tuple[ImageFont.FreeTypeFont, list[str]]:
    for size in (108, 92, 80, 70, 60, 52, 46):
        face = font(size)
        lines = wrap(draw, text, face, max_w)
        if len(lines) <= max_lines and len(lines) * size * 1.06 <= 330:
            return face, lines
    return face, lines[:max_lines]


def draw_mark(draw: ImageDraw.ImageDraw, x: float, y: float, height: float, bars: tuple) -> float:
    """The three stepped bars of public/logo.svg. Returns the mark's width."""
    k = height / 38
    for i, color in enumerate(bars):
        left, top = x + 6 * i * k, y + 13.5 * i * k
        draw.rectangle([left, top, left + 32 * k - 1, top + 11 * k - 1], fill=color)
    return 44 * k


def save_card(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "PNG", optimize=True)


def card(section: str, title: str, foot: str, dest: Path) -> None:
    ground, text, bars = CARD_LOOK.get(section, PLAIN_LOOK)
    image = Image.new("RGB", (1200, 630), ground)
    draw = ImageDraw.Draw(image)
    width = draw_mark(draw, 72, 64, 58, bars)
    draw.text((72 + width + 20, 93), "Rycode", font=font(46, 640, 112), fill=text, anchor="lm")
    face, lines = fit_title(draw, title, 1050, 4)
    step = round(face.size * 1.06)
    y = 500 - step * len(lines)
    for line in lines:
        draw.text((72, y), line, font=face, fill=text)
        y += step
    draw.text((72, 552), foot, font=font(32, 500, 100), fill=text, anchor="lm")
    save_card(image, dest)


SECTION_LABELS = {
    "economics": "Economics",
    "risk": "Risk",
    "ai": "A.I.",
    "opinions": "Opinions",
}


def og_only(slugs: list[str]) -> None:
    """Redraw article og cards for the given catalog slugs, nothing else."""
    articles = {a["slug"]: a for a in json.loads(DATA.read_text())}
    for slug in slugs:
        article = articles.get(slug)
        if article is None:
            raise SystemExit(f"no catalog slug {slug}")
        dest = OG / "articles" / f"{slug}.png"
        card(article["section"], article["title"], SECTION_LABELS[article["section"]], dest)
        print("og", dest.relative_to(ROOT), dest.stat().st_size)


def draw_cards(articles: list[dict]) -> None:
    sections = {
        "home": ("Rycode", "Economics, risk, and A.I."),
        "economics": ("Economics", "Prices, cycles, and trade-offs."),
        "risk": ("Risk", "Tails and what actually breaks."),
        "ai": ("A.I.", "Compare models. Learn how the parts work."),
        "about": ("About", "Jeffrey Ryan. GRC, and learning AI in public."),
        "contact": ("Contact", "Write to Rycode."),
    }
    for key, (name, dek) in sections.items():
        card(key, name, dek, OG / "sections" / f"{key}.png")
    for name in ("og-hub.png", "og-image.png"):
        card("home", *sections["home"], ROOT / "public" / name)
    for article in articles:
        card(article["section"], article["title"], SECTION_LABELS[article["section"]], OG / "articles" / f"{article['slug']}.png")
    print("og bytes", sum(p.stat().st_size for p in OG.rglob("*.png")))


def draw_icons() -> None:
    """favicon.ico and apple-touch-icon.png from the same mark as favicon.svg."""
    def icon(size: int) -> Image.Image:
        big = Image.new("RGB", (size * 8, size * 8), PAPER)
        k = size * 8 / 56
        draw_mark(ImageDraw.Draw(big), 6 * k, 9 * k, 38 * k, PLAIN_LOOK[2])
        return big.resize((size, size), Image.Resampling.LANCZOS)

    icon(180).save(ROOT / "public" / "apple-touch-icon.png", "PNG", optimize=True)
    icon(48).save(ROOT / "public" / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])


def main() -> None:
    if len(sys.argv) > 1 and sys.argv[1] == "--cards":
        draw_cards(json.loads(DATA.read_text()))
        draw_icons()
        return
    if len(sys.argv) > 1 and sys.argv[1] == "--og":
        og_only(sys.argv[2:])
        return
    sizes = resize_glyphs()
    print("glyphs", json.dumps(sizes, indent=2))
    articles = build_catalog_real()
    DATA.parent.mkdir(parents=True, exist_ok=True)
    DATA.write_text(json.dumps(articles, indent=2) + "\n")
    print(f"articles {len(articles)}")

    draw_cards(articles)


if __name__ == "__main__":
    main()
