import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";
import { renderLayout } from "./_lib/layout";
import { escAttr, escHtml, htmlResponse } from "./_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const res = await env.DB.prepare(
    `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id AND p.is_active = 1) as cnt
     FROM brands b ORDER BY b.is_exclusive DESC, b.sort_order ASC`
  ).all<any>();
  const brands = res.results || [];

  const body = `
  <section class="container" style="padding:26px 0 44px;">
    <div class="breadcrumbs"><a href="/">صفحه اصلی</a> <span>/</span> <span>برندها و KIJA</span></div>
    <div class="section-head">
      <div>
        <span class="badge">همکاری رسمی با ${escHtml(s.partner_count || "20")} کارخانه</span>
        <h1>برندهای همکار و نمایندگی انحصاری چسب کیجا</h1>
        <p>تأمین مستقیم کاشی، سرامیک، پرسلان و چسب تخصصی نصب با ضمانت اصالت.</p>
      </div>
    </div>
    <div class="grid-3">
      ${brands
        .map(
          (b) => `
        <article class="card card-pad" style="display:flex;flex-direction:column;gap:10px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            ${b.is_exclusive ? '<span class="badge">نمایندگی انحصاری</span>' : '<span class="spec-pill">کارخانه همکار</span>'}
            <span style="font-size:0.8rem;color:var(--text-muted);">${escHtml(b.cnt)} محصول</span>
          </div>
          <h2 style="margin:0;font-size:1.25rem;">${escHtml(b.name_fa)}</h2>
          <small style="color:var(--gold);font-weight:700;">${escHtml(b.name_en)}</small>
          <p style="margin:0;font-size:0.9rem;color:var(--text-muted);">${escHtml(b.description_fa)}</p>
          <div style="margin-top:auto;padding-top:10px;">
            <a href="/brand/${escAttr(b.slug)}" class="btn btn-outline btn-sm">مشاهده صفحه برند و محصولات</a>
          </div>
        </article>`
        )
        .join("")}
    </div>
  </section>`;

  return htmlResponse(
    renderLayout({
      title: `برندهای همکار و چسب کیجا (KIJA) | ${s.site_short_name}`,
      activeNav: "brands",
      settings: s,
      body,
    })
  );
};
