// Serves the static site and makes the social card image absolute, because
// Open Graph needs a full URL and the HTML keeps a relative path for local use.
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    const type = response.headers.get('content-type') ?? '';
    if (!type.startsWith('text/html')) return response;

    const html = await response.text();
    const origin = new URL(request.url).origin;
    const fixed = html
      .replaceAll('content="assets/social.png"', `content="${origin}/assets/social.png"`)
      .replaceAll('content="../assets/social.png"', `content="${origin}/assets/social.png"`);
    if (fixed === html) return new Response(html, response);

    const headers = new Headers(response.headers);
    headers.delete('content-length');
    headers.delete('content-encoding');
    headers.delete('etag');
    return new Response(fixed, { status: response.status, headers });
  },
};
