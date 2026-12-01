# Arthix — Official Website

AI-powered business & finance intelligence. A fast, responsive, single-page startup website — plain HTML, CSS and JavaScript (no build step, no cost).

## Structure
```
index.html        → All page content (text, sections)
css/style.css     → Design (colors in :root at the top)
js/main.js        → Animations, menu, tabs, pricing toggle, waitlist form
assets/logo.svg   → Logo & favicon
```

## Run locally
Just open `index.html` in a browser. Or, with Python installed:
```bash
python -m http.server 8000
```
then visit http://localhost:8000

## Go live for free (GitHub Pages)
1. Repo → **Settings** → **Pages**
2. Source: **Deploy from a branch** → Branch: `main` / `(root)` → **Save**
3. After ~1 minute the site is live at `https://<username>.github.io/arthix-website/`

## Make the waitlist form save entries (free)
1. Sign up at https://formspree.io (free plan) and create a form
2. Copy the endpoint (looks like `https://formspree.io/f/xxxxxxx`)
3. Paste it into `FORM_ENDPOINT` at the top of `js/main.js`

## Customise
- **Colors:** edit `--primary`, `--blue`, `--cyan`, `--grad` in `css/style.css`
- **Text / pricing / FAQ:** edit `index.html`
- **Social links:** footer section of `index.html` (replace `href="#"`)
