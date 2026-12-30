import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { renderLayout } from "../_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl } from "../_lib/security";
import { injectInternalLinks, loadInternalLinks } from "../_lib/linker";
import { breadcrumbSchema, jsonLdScript } from "../_lib/seo";

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const slug = String(params.slug || "").trim();
  const s = await loadSettings(env.DB);
  const siteUrl = safeUrl(s.site_url || "https://asam-ceram.ir", "https://asam-ceram.ir");

  const product = await env.DB.prepare(
    `SELECT p.*, b.name_fa as brand_name, b.slug as brand_slug, c.name_fa as category_name, c.slug as category_slug
     FROM products p
     LEFT JOIN brands b ON b.id = p.brand_id
     LEFT JOIN categories c ON c.id = p.category_id
     WHERE p.slug = ?1 AND p.is_active = 1`
  )
    .bind(slug)
    .first<any>();

  if (!product) {
    return htmlResponse(
      renderLayout({
        title: "محصول یافت نشد | آسام سرام",
        settings: s,
        body: `<section class="container" style="padding:60px 0;text-align:center;"><h1>محصول مورد نظر یافت نشد</h1><a href="/products" class="btn btn-primary">بازگشت به کاتالوگ</a></section>`,
      }),
      404
    );
  }

  const [imagesRes, relatedRes, linkRules] = await Promise.all([
    env.DB.prepare("SELECT image_url, alt_fa, role FROM product_images WHERE product_id = ?1 ORDER BY sort_order ASC")
      .bind(product.id)
      .all<any>(),
    env.DB.prepare(
      `SELECT slug, title_fa, size_label, finish, main_image_url, code FROM products
       WHERE is_active = 1 AND id != ?1 AND (category_id = ?2 OR brand_id = ?3)
       ORDER BY is_featured DESC LIMIT 4`
    )
      .bind(product.id, product.category_id, product.brand_id)
      .all<any>(),
    loadInternalLinks(env.DB),
  ]);

  const images = imagesRes.results?.length
    ? imagesRes.results
    : [{ image_url: product.main_image_url, alt_fa: product.title_fa, role: "main" }];
  const related = relatedRes.results || [];
  const linkedDesc = injectInternalLinks(escHtml(product.description_fa), linkRules, `/product/${product.slug}`);
  const cov = Number(product.coverage_sqm_box || 1.44);

  const productLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title_fa,
    sku: product.code || product.slug,
    description: product.short_desc_fa,
    image: images.map((im: any) => `${siteUrl}${im.image_url}`),
    brand: { "@type": "Brand", name: product.brand_name || "آسام سرام" },
  };

  const jsonLd =
    jsonLdScript(productLd) +
    jsonLdScript(
      breadcrumbSchema(siteUrl, [
        { name: "صفحه اصلی", url: "/" },
        { name: "محصولات", url: "/products" },
        ...(product.category_slug ? [{ name: product.category_name, url: `/products?category=${product.category_slug}` }] : []),
        { name: product.title_fa, url: `/product/${product.slug}` },
      ])
    );

  const body = `
  <section class="container" style="padding:20px 0 44px;">
    <nav class="breadcrumbs">
      <a href="/">صفحه اصلی</a> <span>/</span>
      <a href="/products">محصولات</a> <span>/</span>
      ${product.category_slug ? `<a href="/products?category=${escAttr(product.category_slug)}">${escHtml(product.category_name)}</a> <span>/</span>` : ""}
      <span>${escHtml(product.title_fa)}</span>
    </nav>

    <div class="product-detail-grid">
      <div>
        <img id="gallery-main-img" class="gallery-main" src="${escAttr(safeUrl(images[0].image_url))}" alt="${escAttr(product.title_fa)}" />
        ${
          images.length > 1
            ? `<div class="gallery-thumbs">
                ${images
                  .map(
                    (im: any, idx: number) =>
                      `<img src="${escAttr(safeUrl(im.image_url))}" alt="${escAttr(im.alt_fa)}" class="${idx === 0 ? "active" : ""}" data-gallery-src="${escAttr(safeUrl(im.image_url))}" />`
                  )
                  .join("")}
              </div>`
            : ""
        }
      </div>

      <div class="card card-pad">
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
          ${product.code ? `<span class="badge badge-dark">کد: ${escHtml(product.code)}</span>` : ""}
          ${product.brand_slug ? `<a class="badge" href="/brand/${escAttr(product.brand_slug)}">${escHtml(product.brand_name)}</a>` : ""}
        </div>
        <h1 style="margin:6px 0;font-size:1.55rem;">${escHtml(product.title_fa)}</h1>
        ${product.title_en ? `<div style="color:var(--text-muted);font-size:0.9rem;direction:ltr;text-align:right;margin-bottom:10px;">${escHtml(product.title_en)}</div>` : ""}
        <p style="margin:8px 0 14px;font-size:0.94rem;color:var(--text-muted);">${linkedDesc}</p>

        <table class="specs-table">
          <tr><th>ابعاد اسمی</th><td>${escHtml(product.size_label || "—")}</td></tr>
          <tr><th>نوع سطح</th><td>${escHtml(product.finish || "—")}</td></tr>
          <tr><th>رنگ</th><td>${escHtml(product.color_fa || "—")}</td></tr>
          <tr><th>نوع بدنه</th><td>${escHtml(product.body_type_fa || "پرسلان تمام‌بدنه")}</td></tr>
          <tr><th>پوشش هر کارتن</th><td>${escHtml(cov)} متر مربع (${escHtml(product.pieces_per_box || 1)} عدد)</td></tr>
          <tr><th>کاربرد پیشنهادی</th><td>${escHtml(product.usage_fa || "—")}</td></tr>
        </table>

        <div style="display:flex;gap:10px;flex-wrap:wrap;margin:16px 0;">
          <button type="button" class="btn btn-primary" style="flex:1;" data-add-quote data-slug="${escAttr(product.slug)}" data-title="${escAttr(product.title_fa)}">افزودن به استعلام قیمت</button>
          <a href="${escAttr(safeUrl(s.cv_url))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">تماس سریع</a>
        </div>

        <!-- Tile Calculator -->
        <form data-tile-calc onsubmit="return false;" style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border);">
          <strong style="display:block;margin-bottom:10px;">محاسبه‌گر کارتن برای این محصول</strong>
          <input type="hidden" data-calc-cov value="${escAttr(cov)}" />
          <div class="form-grid">
            <div class="field">
              <label>مساحت (متر مربع)</label>
              <input type="number" step="0.5" min="1" value="50" data-calc-area />
            </div>
            <div class="field">
              <label>ضریب پرت</label>
              <select data-calc-waste>
                <option value="5">۵٪</option>
                <option value="10" selected>۱۰٪</option>
                <option value="15">۱۵٪</option>
              </select>
            </div>
          </div>
          <div class="calc-result">
            <div><strong data-out-total>55.0 م²</strong><span>با پرت</span></div>
            <div><strong data-out-boxes>39 کارتن</strong><span>تعداد کارتن</span></div>
            <div><strong data-out-glue>14 کیسه ۲۰ک</strong><span>چسب KIJA</span></div>
          </div>
        </form>
      </div>
    </div>

    <!-- Inline Consultation Form -->
    <div class="card card-pad" style="margin-top:26px;">
      <h2 style="margin:0 0 8px;">ثبت استعلام قیمت و موجودی برای ${escHtml(product.title_fa)}</h2>
      <p style="margin:0 0 16px;color:var(--text-muted);font-size:0.9rem;">درخواست شما مستقیم در سیستم ثبت می‌شود و کارشناسان آسام سرام از شعبه یزد یا قشم تماس می‌گیرند.</p>
      <form data-inquiry-form>
        <input type="hidden" name="product_slug" value="${escAttr(product.title_fa)} (${escAttr(product.code || product.slug)})" />
        <div data-form-status style="display:none;"></div>
        <div class="form-grid">
          <div class="field"><label>نام و نام خانوادگی *</label><input type="text" name="full_name" required /></div>
          <div class="field"><label>شماره تماس *</label><input type="tel" name="phone" required /></div>
          <div class="field"><label>شهر مقصد</label><input type="text" name="city" /></div>
          <div class="field"><label>متراژ مورد نیاز (م²)</label><input type="number" step="0.1" name="area_sqm" /></div>
          <div class="field full"><label>پیام یا توضیح تکمیلی</label><textarea name="message" rows="2"></textarea></div>
        </div>
        <button type="submit" class="btn btn-primary" style="margin-top:12px;">ارسال درخواست استعلام</button>
      </form>
    </div>

    ${
      related.length
        ? `<div class="section" style="padding-bottom:0;">
            <div class="section-head"><h2>محصولات مرتبط</h2><a href="/products" class="btn btn-outline btn-sm">همه محصولات</a></div>
            <div class="grid-4">
              ${related
                .map(
                  (r: any) => `
                <article class="card">
                  <a class="prod-img-wrap" href="/product/${escAttr(r.slug)}"><img src="${escAttr(safeUrl(r.main_image_url))}" alt="${escAttr(r.title_fa)}" loading="lazy" /></a>
                  <div class="prod-body">
                    <h3 class="prod-title"><a href="/product/${escAttr(r.slug)}">${escHtml(r.title_fa)}</a></h3>
                    <div class="prod-meta"><span class="spec-pill">${escHtml(r.size_label)}</span><span class="spec-pill">${escHtml(r.finish)}</span></div>
                  </div>
                </article>`
                )
                .join("")}
            </div>
          </div>`
        : ""
    }
  </section>`;

  return htmlResponse(
    renderLayout({
      title: `${product.title_fa} | ${s.site_short_name}`,
      description: product.short_desc_fa,
      canonical: `${siteUrl}/product/${product.slug}`,
      activeNav: "products",
      settings: s,
      jsonLd,
      body,
    }),
    200,
    { "Cache-Control": "public, max-age=120, s-maxage=600" }
  );
};
