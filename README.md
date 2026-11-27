# Edgars Dudins: portfolio

A fast, accessible, single-page portfolio for a cloud contact center and CRM specialist working with Salesforce, Amazon Connect and Genesys Cloud CX.
It is plain HTML, CSS and vanilla JavaScript, with no framework, no build step, no trackers and no cookies.

- **Lighthouse (local):** 100 / 100 / 100 / 100 on mobile and desktop
- **Themes:** light and dark follow the system setting, with a manual toggle (saved)
- **Languages:** English, plus a Latvian (LV) toggle (saved; `?lang=lv` also works)
- **Modern CSS:** `@layer`, native nesting, `oklch()`/`color-mix()`/`light-dark()`, container queries, `:has()`, scroll-driven animations, View Transitions, Popover API. Everything degrades gracefully and respects `prefers-reduced-motion`.

## Project structure

```
index.html              The page: semantic HTML, meta/OG/Twitter, JSON-LD Person, CSP
css/styles.css          All styles, organised in cascade layers
js/main.js              Theme, language, nav, copy-email, mailto form (ES module)
js/i18n.js              Latvian strings (English lives in index.html)
assets/fonts/           Self-hosted variable fonts (Geist, Space Grotesk) + OFL licences
assets/favicon.svg      SVG favicon (adapts to dark mode)
assets/apple-touch-icon.png
assets/og-image.png     1200×630 social sharing image
tools/og-image.html     Source for og-image.png
robots.txt, sitemap.xml
```

## Run locally

Opening `index.html` directly (double-click) works for reading: all content and fonts render.
However, browsers block ES modules on `file://`, so the theme and language toggles stay hidden.
For the full experience, serve the folder:

```bash
cd Portfolio
python3 -m http.server 8080      # or: npx serve .
# then open http://localhost:8080
```

## Before publishing

The canonical URL, social preview and sitemap use `https://edgars-dudins.github.io/`.
If the domain changes, update it in `index.html`, `robots.txt` and `sitemap.xml`.
Review content for employer or client confidentiality before adding project details,
and proofread the Latvian text in `js/i18n.js`.
Optionally, add a portrait using the commented `<picture>` snippet in the About section.

## Deploy

All three hosts serve the folder as-is, with no build command and the output directory set to the project root.

### GitHub Pages
The personal site uses the `edgars-dudins.github.io` repository and publishes the
`main` branch from `/ (root)` under **Settings → Pages**. The `.nojekyll` file
serves the site as-is. Push updates to `main` to publish them.

### Netlify
- Drag and drop the folder onto <https://app.netlify.com/drop>, **or**
- Connect the repo, leave **Build command** empty and set **Publish directory** to `.`

### Cloudflare Pages
- **Workers & Pages → Create → Pages → Connect to Git** (or **Direct Upload**).
- Set Framework preset to *None*, leave Build command empty, and set Build output directory to `/`.

## Maintenance notes

### Content Security Policy
`index.html` ships a strict CSP `<meta>` tag: same-origin only, with no third parties.
It allows the small inline theme script in `<head>` by its SHA-256 hash.
**If you edit that inline script, regenerate the hash** and paste it into the CSP:

```bash
python3 -c "import re,hashlib,base64;s=open('index.html').read();m=re.search(r'<script>(.*?)</script>',s,re.S);print(base64.b64encode(hashlib.sha256(m.group(1).encode()).digest()).decode())"
```

### Contact form
The form has no backend. With JS, it opens the visitor's email app with a pre-filled message (`mailto:`).
To use a form service instead:
1. Set `action="https://formspree.io/f/XXXX"` on `<form id="contact-form">` (or add `data-netlify="true"` on Netlify).
2. Change `method` to `post` and remove `enctype`.
3. Add the `data-native-submit` attribute so the JS lets the browser submit normally.
4. Add the service origin to `form-action` in the CSP.

### Translations
Elements with `data-i18n="key"` (text) or `data-i18n-label="key"` (aria-label) are translated.
English is read from the HTML at startup; Latvian comes from `js/i18n.js`.
To add text, put the English in the HTML with a new key and add the same key to `lv`.

### Regenerating the OG image
After editing `tools/og-image.html`:
```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars \
  --force-device-scale-factor=1 --window-size=1200,630 \
  --screenshot=assets/og-image.png "file://$PWD/tools/og-image.html"
```

### Caching (optional)
Fonts and images rarely change. On Netlify or Cloudflare Pages, you can add a `_headers` file:
```
/assets/*
  Cache-Control: public, max-age=31536000, immutable
```

## Credits
- Fonts: [Geist](https://vercel.com/font) and [Space Grotesk](https://floriankarsten.github.io/space-grotesk/), both under the SIL Open Font License 1.1 (see `assets/fonts/`).
- Icons: hand-drawn inline SVG.
