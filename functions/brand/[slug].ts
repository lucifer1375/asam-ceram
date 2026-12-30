import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { renderLayout } from "../_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const slug = String(params.slug || "").trim();
  const s = await loadSettings(env.DB);

  const brand = await env.DB.prepare("SELECT * FROM brands WHERE slug = ?1").bind(slug).first<any>();
  if (!brand) {
    return htmlResponse(
      renderLayout({
        title: "برند یافت نشد | آسام سرام",
        settings: s,
        body: `<section class="container" style="padding:60px 0;text-align:center;"><h1>برند مورد نظر یافت نشد</h1><a href="/brands" class="btn btn-primary">بازگشت به برندها</a></section>`,
      }),
      404
    );
  }

  const prodRes = await env.DB.prepare(
    `SELECT slug, code, title_fa, size_label, finish, main_image_url FROM products WHERE brand_id = ?1 AND is_active = 1 ORDER BY is_featured DESC, id ASC`
  )
    .bind(brand.id)
    .all<any>();
  const products = prodRes.results || [];

  const body = `
  <section class="container" style="padding:26px 0 44px;">
    <div class="breadcrumbs"><a href="/">صفحه اصلی</a> <span>/</span> <a href="/brands">برندها</a> <span>/</span> <span>${escHtml(brand.name_fa)}</span></div>
    <div class="card card-pad" style="margin-bottom:24px;">
      ${brand.is_exclusive ? '<span class="badge" style="margin-bottom:10px;">نمایندگی انحصاری آسام سرام</span>' : ""}
      <h1 style="margin:6px 0;">${escHtml(brand.name_fa)}</h1>
      <p style="color:var(--gold);font-weight:700;margin:0 0 8px;">${escHtml(brand.tagline_fa)}</p>
      <p style="color:var(--text-muted);margin:0 0 16px;">${escHtml(brand.description_fa)}</p>
      <button type="button" class="btn btn-primary btn-sm" data-open-quote>استعلام قیمت و موجودی ${escHtml(brand.name_fa)}</button>
    </div>

    ${
      products.length
        ? `<div class="grid-4">
            ${products
              .map(
                (p: any) => `
              <article class="card">
                <a class="prod-img-wrap" href="/product/${escAttr(p.slug)}">
                  <img src="${escAttr(safeUrl(p.main_image_url))}" alt="${escAttr(p.title_fa)}" loading="lazy" />
                  ${p.code ? `<div class="prod-badge-pos"><span class="badge badge-dark">${escHtml(p.code)}</span></div>` : ""}
                </a>
                <div class="prod-body">
                  <h3 class="prod-title"><a href="/product/${escAttr(p.slug)}">${escHtml(p.title_fa)}</a></h3>
                  <div class="prod-meta"><span class="spec-pill">${escHtml(p.size_label)}</span><span class="spec-pill">${escHtml(p.finish)}</span></div>
                  <div class="prod-actions">
                    <a class="btn btn-outline btn-sm" href="/product/${escAttr(p.slug)}">مشخصات</a>
                    <button type="button" class="btn btn-primary btn-sm" data-add-quote data-slug="${escAttr(p.slug)}" data-title="${escAttr(p.title_fa)}">استعلام</button>
                  </div>
                </div>
              </article>`
              )
              .join("")}
          </div>`
        : `<div class="card card-pad" style="text-align:center;"><p style="color:var(--text-muted);">برای استعلام قیمت عمده و موجودی این برند با شعب یزد و قشم تماس بگیرید.</p><a href="/contact" class="btn btn-outline btn-sm">تماس با ما</a></div>`
    }
  </section>`;

  return htmlResponse(
    renderLayout({
      title: `${brand.name_fa} | ${s.site_short_name}`,
      activeNav: "brands",
      settings: s,
      body,
    })
  );
};
