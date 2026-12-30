import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const site = (s.site_url || "https://asam-ceram.ir").replace(/\/$/, "");
  const [prods, brands, posts] = await Promise.all([
    env.DB.prepare("SELECT slug, updated_at FROM products WHERE is_active = 1").all<any>(),
    env.DB.prepare("SELECT slug FROM brands").all<any>(),
    env.DB.prepare("SELECT slug, updated_at FROM blog_posts WHERE is_published = 1").all<any>(),
  ]);

  const urls: Array<{ loc: string; lastmod?: string }> = [
    { loc: `${site}/` },
    { loc: `${site}/products` },
    { loc: `${site}/brands` },
    { loc: `${site}/about` },
    { loc: `${site}/blog` },
    { loc: `${site}/contact` },
    { loc: `${site}/cv` },
  ];
  for (const p of prods.results || []) urls.push({ loc: `${site}/product/${encodeURIComponent(p.slug)}`, lastmod: p.updated_at });
  for (const b of brands.results || []) urls.push({ loc: `${site}/brand/${encodeURIComponent(b.slug)}` });
  for (const a of posts.results || []) urls.push({ loc: `${site}/blog/${encodeURIComponent(a.slug)}`, lastmod: a.updated_at });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${String(u.lastmod).slice(0, 10)}</lastmod>` : ""}</url>`).join("\n")}
</urlset>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
};
