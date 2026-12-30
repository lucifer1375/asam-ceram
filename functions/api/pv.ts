import type { Env } from "../_lib/env";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    const ua = (request.headers.get("User-Agent") || "").toLowerCase();
    if (/bot|crawl|spider|slurp|curl|wget|preview|lighthouse/.test(ua)) {
      return new Response(null, { status: 204 });
    }
    const body = (await request.json().catch(() => ({}))) as { path?: string };
    let path = String(body.path || "/").split("?")[0].slice(0, 120);
    if (!path.startsWith("/")) path = "/" + path;
    if (path.startsWith("/admin") || path.startsWith("/api") || path.startsWith("/media")) {
      return new Response(null, { status: 204 });
    }
    const day = new Date().toISOString().slice(0, 10);
    await env.DB.prepare(
      "INSERT INTO page_views_daily (day, path, views) VALUES (?1, ?2, 1) ON CONFLICT(day, path) DO UPDATE SET views = views + 1"
    )
      .bind(day, path)
      .run();
  } catch {}
  return new Response(null, { status: 204 });
};