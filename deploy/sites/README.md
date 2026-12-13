# Static site deploy (Freebuff Sites)

GitHub Pages is not available for this private repository on the current plan
(the API answers 422: "Your current plan does not support GitHub Pages for this
repository"). The static site in `site/` is published on Freebuff Sites instead.

| Field | Value |
|---|---|
| Site id | `7d3a1f42-6c8e-4b21-9f5a-2e8c4d6b0a13` |
| Preview | https://endless-1v1-zb-py4qoc-preview.freebuff.site |
| Production | https://endless-1v1-zb-py4qoc.freebuff.site |

The deploy uses `sites.manifest.json` at the repository root and the asset
Worker in this folder. The Worker only calls `env.ASSETS.fetch(request)`; the
pages carry the absolute social card URL, so no request-time rewrite is needed.
The deploy notes that used to sit in `site/README.md` are now in
[`../../docs/site-deploy.md`](../../docs/site-deploy.md), outside the published
folder.

To publish a new copy after a site change, deploy the same manifest again and
check the pages on the preview URL before publishing production.

The companion server is not part of this deploy; Sites cannot run a Bun process
with a SQLite file.
