import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";
import { renderLayout } from "./_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl } from "./_lib/security";
import { formatJalali } from "./_lib/jalali";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const res = await env.DB.prepare(
    "SELECT slug, title_fa, excerpt_fa, cover_image_url, published_at FROM blog_posts WHERE is_published = 1 ORDER BY published_at DESC"
  ).all<any>();
  const posts = res.results || [];

  const body = `
  <section class="container" style="padding:26px 0 44px;">
    <div class="breadcrumbs"><a href="/">صفحه اصلی</a> <span>/</span> <span>راهنمای خرید و مجله</span></div>
    <div class="section-head">
      <div>
        <span class="badge">مجله تخصصی</span>
        <h1>راهنمای خرید، انتخاب و نصب کاشی و سرامیک</h1>
      </div>
    </div>
    <div class="grid-3">
      ${posts
        .map(
          (p) => `
        <article class="card">
          <a class="prod-img-wrap" href="/blog/${escAttr(p.slug)}">
            <img src="${escAttr(safeUrl(p.cover_image_url))}" alt="${escAttr(p.title_fa)}" loading="lazy" />
          </a>
          <div class="prod-body">
            <span style="font-size:0.78rem;color:var(--gold);font-weight:700;">${escHtml(formatJalali(p.published_at))}</span>
            <h2 class="prod-title"><a href="/blog/${escAttr(p.slug)}">${escHtml(p.title_fa)}</a></h2>
            <p style="margin:0;font-size:0.88rem;color:var(--text-muted);">${escHtml(p.excerpt_fa)}</p>
            <div class="prod-actions"><a href="/blog/${escAttr(p.slug)}" class="btn btn-outline btn-sm">ادامه مطلب</a></div>
          </div>
        </article>`
        )
        .join("")}
    </div>
  </section>`;

  return htmlResponse(
    renderLayout({
      title: `راهنمای خرید | ${s.site_short_name}`,
      activeNav: "blog",
      settings: s,
      body,
    })
  );
};
