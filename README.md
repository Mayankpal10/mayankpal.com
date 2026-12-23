# mayankpal.com

Personal portfolio of Mayank Pal.

- `coming-soon/` is the holding page that is live while the portfolio is being built: one self-contained
  `index.html` (pixel scene drawn on a canvas, original chiptune made with Web Audio, no libraries, no
  network requests), plus the icons, the link-preview image and a small 404 page.
- `scripts/seal-csp.mjs <page>` recomputes the page's Content-Security-Policy hashes. Run it after every
  edit to a page in `coming-soon/`.
- `scripts/deploy.sh [folder]` publishes a folder to the live site (the `gh-pages` branch). It refuses to
  publish a page whose security policy is stale.
