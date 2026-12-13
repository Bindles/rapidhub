# Website

The static site for **Endless 1v1 ZB**. It is hand-written HTML and CSS with no build step,
framework, external fonts or client-side JavaScript. This note sits in `docs/` so the
published site does not serve it.

## Pages

- [`index.html`](../site/index.html) — landing page: the loop, live solo captures and current status.
- [`how-it-was-made.html`](../site/how-it-was-made.html) — long build write-up: design, map, Verse and open tests.
- [`blog/index.html`](../site/blog/index.html) — devlog index.
- [`blog/level-design-final.html`](../site/blog/level-design-final.html) — the design freeze: what is final and what still needs a live test.
- [`blog/warmup-is-the-queue.html`](../site/blog/warmup-is-the-queue.html) — the queue model and the reserve.
- [`blog/ten-courts.html`](../site/blog/ten-courts.html) — the hub, the ten courts and the memory budget.
- [`blog/two-human-gate.html`](../site/blog/two-human-gate.html) — the PC2 limitation and the next test.
- [`level-final.html`](../site/level-final.html) — final static level record: counts, six decisions, change freeze and the open gates.
- [`level-board.html`](../site/level-board.html) — level-design kanban: 20/20 required build done and frozen, 9 open release gates and 1 descoped pass, plus a filterable ten-court atlas with design notes.
- [`logic-board.html`](../site/logic-board.html) — logic and features kanban: gameplay loop, records, HUD, backend and the live gates.

## Preview

From the repository root:

```bash
bun run site
```

Open <http://127.0.0.1:4317/>. The preview server is [`tools/site-server.js`](../tools/site-server.js)
and binds to `127.0.0.1` only. The hero and screenshot images are compressed JPEGs; the logo and
social card are PNGs. The original PNGs are in `../assets/` and `../captures/`.

## Deploy

The site is published on Freebuff Sites at <https://endless-1v1-zb-py4qoc.freebuff.site>.
GitHub Pages is not available for this private repository on the current plan: the Pages API
answers 422, "Your current plan does not support GitHub Pages for this repository." The site id,
preview URL, manifest and Worker are in [`../deploy/sites/README.md`](../deploy/sites/README.md).

The Pages workflow is [`.github/workflows/pages.yml`](../.github/workflows/pages.yml). It is
**manual** and stays ready for a plan that includes Pages. Run it from **Actions → Deploy site →
Run workflow**.

In the GitHub repository, open **Settings → Pages**, then set **Build and deployment → Source** to
**GitHub Actions**. The workflow needs the `pages` and `id-token` permissions it already declares.
A private repository needs a plan that includes Pages. Do not re-add the push trigger until the
Pages source is set; otherwise every push records a failed deployment.

The workflow rewrites generic `https://github.com/` links in the HTML to the repository URL before
upload. Social cards use the absolute production URL in the HTML, so the local preview, Freebuff
Sites and a future Pages host show the same card.

## Content rules

- The build is in development. Do not claim a two-human duel, season persistence or a 32-player
  scale run has passed.
- The static level design is frozen at 20/20. Do not describe a live release gate as passed.
- Do not add an island code, a hosted backend URL or a public release date until it is real.
- The screenshots are solo captures from the 10 December 2026 build. Keep that label.
- Original code and text are MIT-licensed. Epic assets and trademarks are covered by
  [`../NOTICE.md`](../NOTICE.md).
