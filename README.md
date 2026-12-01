# Arthix — Official Website

AI-powered business & finance intelligence. A fast, responsive, single-page startup website — plain HTML, CSS and JavaScript (no build step, no cost).

## Structure
```
index.html          → Home (hero, explore cards, connect teaser, use cases)
features.html       → Features, deep-dives (dashboards, AI insights, WhatsApp alerts), integrations
how-it-works.html   → 3 steps, behind-the-scenes timeline, security
demo.html           → Interactive demo: "Connect your business" (3 steps) + Ask Arthix chat
pricing.html        → Plans + comparison table
faq.html            → FAQ
contact.html        → Waitlist form
css/style.css       → All design (colors in :root at the top)
js/main.js          → Shared: menu, animations, pricing toggle, waitlist form
js/connect.js       → Connect-your-business demo (app connect simulation, CSV upload, dashboard)
js/demo.js          → Ask Arthix chat, forecast & reports demo
assets/logo.svg     → Logo & favicon
assets/sample-transactions.csv → Sample file customers can download and upload in the demo
```

> The navbar and footer are repeated in every page — if you change a menu link, update it in all 7 HTML files.

### About the demo
- Everything runs in the visitor's browser. Uploaded CSVs are never sent anywhere.
- "Connect apps" is simulated with realistic sample data based on business type & revenue.
- CSV columns understood: `date`, `description`, `category`, `amount` (negative = expense), or bank-style `debit` / `credit`.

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
