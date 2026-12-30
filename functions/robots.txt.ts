import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const site = (s.site_url || "https://asam-ceram.ir").replace(/\/$/, "");
  const txt = `User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${site}/sitemap.xml\n`;
  return new Response(txt, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
};
