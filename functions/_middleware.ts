import type { Env } from "./_lib/env";

// Hostname routing middleware:
// Automatically serves cv.asam-ceram.ir from the exact same Cloudflare Pages project!
export const onRequest: PagesFunction<Env> = async (context) => {
  const url = new URL(context.request.url);
  const host = url.hostname.toLowerCase();

  // Route cv.asam-ceram.ir root to the dedicated profile card HTML
  if (
    (host === "cv.asam-ceram.ir" || host.startsWith("cv.")) &&
    (url.pathname === "/" || url.pathname === "/index.html")
  ) {
    if (context.env.ASSETS) {
      const assetUrl = new URL("/cv.html", url.origin);
      const res = await context.env.ASSETS.fetch(new Request(assetUrl.toString()));
      const headers = new Headers(res.headers);
      headers.set("X-Content-Type-Options", "nosniff");
      headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
      return new Response(res.body, { status: res.status, headers });
    }
  }

  const response = await context.next();
  const headers = new Headers(response.headers);
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  headers.set("X-Frame-Options", "SAMEORIGIN");
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
};
