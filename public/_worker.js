// Self-contained Pages Worker — no external npm imports.
// Serves static assets via the ASSETS binding, falls back to SPA index.html.
// This avoids esbuild bundling failures from @remix-run/cloudflare-pages.
export default {
  async fetch(request, env, ctx) {
    try {
      if (env.ASSETS) {
        const url = new URL(request.url);
        // Try to serve the static asset first
        const response = await env.ASSETS.fetch(request);
        if (response.status !== 404) return response;
        // Fall back to SPA index.html for client-side routing
        const indexReq = new Request(url.origin + "/index.html", request);
        return await env.ASSETS.fetch(indexReq);
      }
    } catch (e) {
      // If ASSETS fetch fails, fall through to fallback response
    }
    // Fallback if ASSETS binding is not available
    return new Response("Hello world", {
      status: 200,
      headers: { "content-type": "text/plain" },
    });
  },
};
