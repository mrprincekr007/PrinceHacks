# Atlas — Digital Product Studio Website

Static marketing website for Atlas, built with pure HTML, CSS and JavaScript.
No build step, no framework — deploy the folder as-is.

## Pages

| Path | Description |
| --- | --- |
| `/` | Root entry — redirects to `/en/` |
| `/en/` | English version |
| `/hi/` | Hindi version (mirrors the English pages for now) |

Shared pages: Home, Work, Services (+ 8 service pages), About, Insights (+ 1 article), Contact, Terms of Use, Privacy Policy.

## Structure

```
.
├── index.html          # Root entry, redirects to /en/
├── en/                 # English pages
├── hi/                 # Hindi pages
├── assets/
│   ├── css/            # style.css, fonts.css
│   ├── js/             # site.js (mobile menu, FAQ accordion, language switch)
│   ├── fonts/          # Self-hosted Geist & Inter (woff2)
│   └── images/         # brand, hero, work, clients, cta, founder, og, services, testimonials, textures
├── favicon.ico
├── favicon.svg
└── robots.txt
```

## Local preview

Any static file server works:

```bash
python -m http.server 3000
# or
npx serve .
```

Open http://localhost:3000

## Deploy (Cloudflare Pages)

- Framework preset: **None**
- Build command: *(empty)*
- Build output directory: `/`

## Notes

- Brand names, client names and images belong to their respective owners.
- The `hi/` pages reuse the English content and will be translated next.
