import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";
import { renderLayout } from "./_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl } from "./_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const s = await loadSettings(env.DB);
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") || "").trim();
  const category = (url.searchParams.get("category") || "").trim();
  const brand = (url.searchParams.get("brand") || "").trim();
  const finish = (url.searchParams.get("finish") || "").trim();
  const page = Math.max(1, parseInt(url.searchParams.get("page") || "1", 10) || 1);
  const pageSize = 12;
  const offset = (page - 1) * pageSize;

  const where: string[] = ["p.is_active = 1"];
  const binds: unknown[] = [];

  if (q) {
    where.push("(p.title_fa LIKE ? OR p.title_en LIKE ? OR p.code LIKE ? OR p.color_fa LIKE ?)");
    const like = `%${q}%`;
    binds.push(like, like, like, like);
  }
  if (category) {
    where.push("c.slug = ?");
    binds.push(category);
  }
  if (brand) {
    where.push("b.slug = ?");
    binds.push(brand);
  }
  if (finish) {
    where.push("p.finish = ?");
    binds.push(finish);
  }
  const whereSql = where.join(" AND ");

  const [countRow, rowsRes, catsRes, brandsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT COUNT(*) as cnt FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE ${whereSql}`
    )
      .bind(...binds)
      .first<{ cnt: number }>(),
    env.DB.prepare(
      `SELECT p.slug, p.code, p.title_fa, p.size_label, p.finish, p.color_fa, p.main_image_url,
              b.name_fa as brand_name, c.name_fa as category_name
       FROM products p
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE ${whereSql}
       ORDER BY p.is_featured DESC, p.id ASC
       LIMIT ? OFFSET ?`
    )
      .bind(...binds, pageSize, offset)
      .all<any>(),
    env.DB.prepare("SELECT slug, name_fa FROM categories ORDER BY sort_order ASC").all<any>(),
    env.DB.prepare("SELECT slug, name_fa FROM brands ORDER BY is_exclusive DESC, sort_order ASC").all<any>(),
  ]);

  const total = Number(countRow?.cnt || 0);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const items = rowsRes.results || [];
  const cats = catsRes.results || [];
  const brands = brandsRes.results || [];

  const qs = (p: number) => {
    const sp = new URLSearchParams();
    if (q) sp.set("q", q);
    if (category) sp.set("category", category);
    if (brand) sp.set("brand", brand);
    if (finish) sp.set("finish", finish);
    sp.set("page", String(p));
    return "/products?" + sp.toString();
  };

  const body = `
  <section class="container" style="padding:26px 0 40px;">
    <div class="breadcrumbs"><a href="/">صفحه اصلی</a> <span>/</span> <span>کاتالوگ محصولات</span></div>
    <div class="section-head">
      <div>
        <span class="badge">کاتالوگ رسمی آسام سرام</span>
        <h1>محصولات کاشی، سرامیک و پرسلان</h1>
        <p>${escHtml(total)} محصول مطابق فیلتر فعلی شما یافت شد.</p>
      </div>
    </div>

    <form class="filter-bar" method="GET" action="/products">
      <input type="text" name="q" value="${escAttr(q)}" placeholder="جستجوی نام، کد، رنگ (مثال: 23920 یا سانتورینی)" />
      <select name="category">
        <option value="">همه دسته‌بندی‌ها</option>
        ${cats.map((c) => `<option value="${escAttr(c.slug)}" ${category === c.slug ? "selected" : ""}>${escHtml(c.name_fa)}</option>`).join("")}
      </select>
      <select name="brand">
        <option value="">همه برندها</option>
        ${brands.map((b) => `<option value="${escAttr(b.slug)}" ${brand === b.slug ? "selected" : ""}>${escHtml(b.name_fa)}</option>`).join("")}
      </select>
      <select name="finish">
        <option value="">نوع سطح</option>
        <option value="پولیش" ${finish === "پولیش" ? "selected" : ""}>پولیش (براق)</option>
        <option value="مات" ${finish === "مات" ? "selected" : ""}>مات</option>
      </select>
      <button type="submit" class="btn btn-primary">اعمال فیلتر</button>
    </form>

    ${
      items.length
        ? `<div class="grid-4">
            ${items
              .map(
                (p) => `
              <article class="card">
                <a class="prod-img-wrap" href="/product/${escAttr(p.slug)}">
                  <img src="${escAttr(safeUrl(p.main_image_url))}" alt="${escAttr(p.title_fa)}" loading="lazy" />
                  ${p.code ? `<div class="prod-badge-pos"><span class="badge badge-dark">${escHtml(p.code)}</span></div>` : ""}
                </a>
                <div class="prod-body">
                  <h3 class="prod-title"><a href="/product/${escAttr(p.slug)}">${escHtml(p.title_fa)}</a></h3>
                  <div class="prod-meta">
                    ${p.size_label ? `<span class="spec-pill">${escHtml(p.size_label)}</span>` : ""}
                    ${p.finish ? `<span class="spec-pill">${escHtml(p.finish)}</span>` : ""}
                    ${p.color_fa ? `<span class="spec-pill">${escHtml(p.color_fa)}</span>` : ""}
                  </div>
                  <div class="prod-actions">
                    <a class="btn btn-outline btn-sm" href="/product/${escAttr(p.slug)}">جزئیات</a>
                    <button type="button" class="btn btn-primary btn-sm" data-add-quote data-slug="${escAttr(p.slug)}" data-title="${escAttr(p.title_fa)}">استعلام</button>
                  </div>
                </div>
              </article>`
              )
              .join("")}
          </div>`
        : `<div class="card card-pad" style="text-align:center;"><h3>محصولی با این فیلتر یافت نشد.</h3><a href="/products" class="btn btn-outline btn-sm">نمایش همه محصولات</a></div>`
    }

    ${
      totalPages > 1
        ? `<nav class="pagination">
            ${Array.from({ length: totalPages }, (_, i) => i + 1)
              .map((num) => `<a class="page-link ${num === page ? "active" : ""}" href="${escAttr(qs(num))}">${num}</a>`)
              .join("")}
          </nav>`
        : ""
    }
  </section>`;

  return htmlResponse(
    renderLayout({
      title: `کاتالوگ محصولات | ${s.site_short_name}`,
      description: "مشاهده، جستجو و فیلتر انواع کاشی و پرسلان آسام سرام بر اساس برند، ابعاد و سطح.",
      canonical: `${s.site_url || "https://asam-ceram.ir"}/products`,
      activeNav: "products",
      settings: s,
      body,
    }),
    200,
    { "Cache-Control": "public, max-age=60, s-maxage=300" }
  );
};
