# EP Services website

Static site (HTML/CSS/JS), no build step, no paid services. Arabic (default, RTL) + English (LTR).

## Files
- `index.html` page shell (header, footer, meta tags)
- `js/config.js` WhatsApp number, Telegram link, social links, portfolio items
- `js/content.js` all text in Arabic and English
- `js/app.js` routing, language switch, request form, WhatsApp message
- `css/style.css` styles and colors (variables at the top)
- `assets/` logo and favicon; put portfolio images in `assets/work/`

## Edit
- Text: `js/content.js` (keep `ar` and `en` in sync).
- Telegram/social: set URLs in `js/config.js`. Empty URLs are hidden (Telegram shows "soon").
- Portfolio: copy an image to `assets/work/`, then in `config.js` set `img: 'assets/work/name.jpg'`, `title`, `desc`, and `placeholder: false`.
- Pages are hash routes: `#/home #/about #/services #/service/<id> #/portfolio #/request #/contact #/faq`.

## Request form
Validates in the browser, then opens `https://wa.me/9647838455282` with a ready message. Files cannot be attached through a link, so the visitor sends them manually in WhatsApp. Nothing is stored. To add a backend later, replace the redirect in `bindForm` (`js/app.js`) with a call to your endpoint.

## Publish free on GitHub Pages
1. Create a free account at github.com and a new public repository (e.g. `ep-services`).
2. Upload all files from this folder (keep the structure), then Commit.
3. Settings > Pages > Source: Deploy from a branch > Branch `main`, folder `/ (root)` > Save.
4. After about a minute the site is at `https://USERNAME.github.io/ep-services/`.

Netlify alternative: app.netlify.com/drop, drag this folder in.
A custom domain can be added later in either service.
