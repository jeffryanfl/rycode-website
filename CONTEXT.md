# CONTEXT.md

Glossary for this repo. Use these words in conversation and in code names.

**Rycode.** Three subjects, Economics, A.I., and Risk, on one shared timeline. Live site: https://rycode.dev. There is no Research door and no Insights door.

**Home.** `/`. Headline, the strip, the three bands, and the year slider on the first screen; then briefs, AI news, market closes, How AI works, and About. Built from the feeds by `src/lib/bands.ts` and `src/pages/index.astro`.

**Band.** A full-width block in one subject's color with a number, a few words, and a drawing of the past year. HOME stacks three: the 10-year yield against 5%, monthly spending to build US data centers, and how far chip stocks and the S&P 500 are below their 52-week peaks.

**Year slider.** The control under the bands (`public/timeline.js`). It moves all three bands to the same week. It never plays by itself.

**Strip.** The one moving line on HOME (`src/components/Ticker.astro`): AI headlines from `ai-tape.json` and closing prices from `tape.json`, each in its subject's color, with a pause button.

**Mark.** Three stepped bars, one for each subject. Next to the word Rycode it is the logo.

**A.I.** Lilac section at `/ai`. A quick reference: compare models first, then learn how the parts work. The compare table builds itself from `src/data/model-facts.json`. No governance angle on the models. The long A.I. essays were pulled on 5 Oct 2026 (sources in `docs/archive/pages/ai/`; old URLs 301 to `/ai/`). Lab doors at `/ai/models/anthropic/` (Opus 5.5 lead, then Sonnet 5.5 and Haiku 5.5), `/ai/models/google/` (Gemini 4 Argon at `/ai/models/google/gemini-4-argon/`), `/ai/models/deepseek/` (V4 Flash lead; V4 Pro still listed; R1/V3 archive), `/ai/models/meta/` (Muse + Llama), `/ai/models/openai/`, `/ai/models/typesafe/` (Jev), and `/ai/models/xai/` (five Grok doors: Models, Grok Build, Grok Bot, Imagine, Voice). Do not invent Meta benches, Llama 3.x cards, or DeepSeek Arena/HLE scores. Current DeepSeek line is V4 — do not lead with V3/R1. Hardware hub at `/ai/hardware/` is five theme cards: power, cooling, chips, data centers, and networks. Terafab (chip fab) is `/ai/hardware/chips/terafab/`. The chips index lists families (Blackwell, Rubin, MTIA, Instinct, Ironwood with Trillium as its prior generation, Trainium2 at `/ai/hardware/chips/trainium/`, Maia 200 at `/ai/hardware/chips/maia/`, Cerebras WSE-3 at `/ai/hardware/chips/cerebras-wse/`, Ascend 910C at `/ai/hardware/chips/ascend/`), not company contracts. Chip photos are self-hosted 760x760 JPGs in `public/ai/hardware/chips/`, set as `image` and `imageAlt` on the plant row and shown on the page with `src/components/ChipFigure.astro` (alt text plus an "Image:" credit line). Ascend has no photo: Huawei's official imagery is labeled Ascend 910, not 910C. Specs stay on those family pages. Meta's buy is `/ai/hardware/chips/meta/`. `/ai/hardware/chips/meta-nvidia/`, `/ai/hardware/chips/meta-amd/`, and `/ai/hardware/chips/meta-broadcom/` 301 there. Terafab stays the factory. Memphis / Colossus (training campus) is `/ai/hardware/data-centers/memphis-colossus/`. Model pages under lab paths from `docs/ai/`. Do not invent benchmarks, average Colossus GPU counts, or call Terafab a data center.

**Paper page.** A long A.I. read in `paper.css` (`/ai/glossary/`, `/ai/swarms/what-an-agent-swarm-is/`). Same type and lilac head as the rest of the section.

**Section page.** `/economics/`, `/ai/`, and `/risk/`. Each opens with its color and a large drawing, then its lists. `/opinions/` is a card grid from `src/data/opinions.json`. Old `/research` links 301 to `/economics/` or to the rehomed essay.

**Opinions.** A card grid at `/opinions`. Empty until `src/data/opinions.json` has rows. No “Coming soon”. A row is `href`, `title`, `dek`, `date`, `related` (other pages on this site), optional `image`. Piece pages are `/opinions/{slug}/` from `src/pages/opinions/[slug].astro`. Also-on-this-site lists `related[]`. Register each piece in `articles.json` (`section` `opinions`), `article-theses.json`, and `concepts.json` article arrays. Do not invent copy.

**Research.** Not a HOME door and not a landing. `/research` and `/research/` 301 to `/economics/`. Old essay URLs 301 to the subject page. `/research/saaspocalypse` and `/research/saaspocalypse/` 301 to `/economics/`. Do not add an Insights door. Do not wire `variant="research"` back.

**Economics.** Green section at `/economics`. No “Coming soon”. Briefs are Astro pages at `/economics/[slug]`. Live briefs, in order: `/economics/still-1998-not-1999/` (Paying up for the boom), `/economics/jobs-print-was-strong-mix-is-the-story/` (Payrolls and the jobs mix). Watch list on `/economics/` from `src/data/economics-watch.json`. The other long essays were pulled on 5 Oct 2026 (sources in `docs/archive/pages/economics/`; old URLs 301 to `/economics/`). Source: `docs/economics/`. Do not create `/economics/people-who-use-ai-get-the-jobs/`. Do not move SaaS exhibit files out of `public/research/exhibits/` unless asked.

**Risk.** Orange section at `/risk`. No “Coming soon”. Not a control-framework page, not L2. The page opens on the watched numbers against their lines, then the AI build-out chain in three steps: building, chip stocks, the market. Pages behind its rows are short briefs at `/risk/[slug]` (Backstory, Where we stand computed from the feeds, What we're watching, Sources; format in AGENTS.md, Brief format). Live under Emerging risks: `/risk/when-force-majeure-hits-the-ai-build-out/` (AI build-out contagion), `/risk/six-percent-that-stays/` (If the 30-year yield holds near 6%), `/risk/when-the-spender-runs-the-printer/` (Debt refinancing), `/risk/oil-and-the-100-line/` (Oil and the $100 line; the old `/economics/warsh-first-hike-oil-and-five-percent-ten-year/` URL 301s here). Old `/risk/panic-before-the-breach/` and the pulled Risk essays 301 to `/risk/`. Do not create `/risk/emerging/`. Sources for the pulled and replaced essays are in `docs/archive/<door>/`.

**Piece.** One article: a brief, a model page, a hardware page, or an opinion. It has a row in `src/data/articles.json`.

**Bind order.** The four constraints on a 72-GPU rack, listed unranked here, ranked in the A.I. essay: grid interconnect, CoWoS and other advanced packaging, HBM, liquid-cooled rack integration.

**Standalone app.** A vanilla HTML/CSS/JS tool under `public/`. It has its own `index.html`. It is not an Astro page.

**Chrome.** Shared top bar and footer.

**Worktree.** A linked working copy of this git repo that T3 Code creates for a thread. Same history as the main checkout. Different folder. Merge back through git.
