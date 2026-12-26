# Rycode

Economics, risk, and A.I. An Astro site. Deployed on Netlify.

**Live:** https://rycode.dev

## Run locally

Requires Node `>=22.12.0`.

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build      # writes dist/
npm run preview    # serves dist/
```

## What's here

```
src/pages/     home (`/`): Economics, Risk, A.I. Section landings: Economics, Risk, A.I. (`/ai`), Opinions (`/opinions/`). About, Contact, Map, Privacy, 404. Old `/research` URLs redirect.
src/           layouts, components, styles
public/        fonts, logo, social cards, and the JSON data feeds.
scripts/       feed updaters, the push script, and the social-card builder
```

`/sitemap.xml` lists the Astro routes for search engines. `/sitemap/` is the same list for people. Both read `src/lib/routes.ts`.

## Social card

The cards and icons come from one script (Python with Pillow):

```bash
python3 scripts/build-chrome-assets.py --cards       # all cards and icons
python3 scripts/build-chrome-assets.py --og <slug>   # one article's card
```

## Deployment

Netlify runs `npm run build` and publishes `dist/`.

## License

All rights reserved. See [LICENSE](LICENSE) for the full terms. In short: personal browser viewing is fine; copying, redistribution, or training machine-learning models on this content is not.

Contact: contact@rycode.dev
