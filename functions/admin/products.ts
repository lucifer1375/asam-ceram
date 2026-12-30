import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, safeUrl, slugify, timingSafeEqual } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const [prods, brands, cats] = await Promise.all([
    env.DB.prepare("SELECT p.id, p.slug, p.code, p.title_fa, p.size_label, p.finish, p.is_featured, b.name_fa as brand_name FROM products p LEFT JOIN brands b ON b.id=p.brand_id ORDER BY p.id DESC LIMIT 60").all<any>(),
    env.DB.prepare("SELECT id, name_fa FROM brands ORDER BY sort_order ASC").all<any>(),
    env.DB.prepare("SELECT id, name_fa FROM categories ORDER BY sort_order ASC").all<any>(),
  ]);

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <h2 style="margin:0 0 12px;">افزودن محصول جدید</h2>
    <form method="POST" action="/admin/products">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <input type="hidden" name="action" value="create" />
      <div class="form-grid">
        <div class="field"><label>عنوان فارسی *</label><input type="text" name="title_fa" required /></div>
        <div class="field"><label>کد محصول</label><input type="text" name="code" /></div>
        <div class="field"><label>اسلاگ انگلیسی (اختیاری)</label><input type="text" name="slug" /></div>
        <div class="field"><label>ابعاد</label><input type="text" name="size_label" value="120×120 سانتی‌متر" /></div>
        <div class="field"><label>برند</label><select name="brand_id">${(brands.results || []).map((b: any) => `<option value="${b.id}">${escHtml(b.name_fa)}</option>`).join("")}</select></div>
        <div class="field"><label>دسته‌بندی</label><select name="category_id">${(cats.results || []).map((c: any) => `<option value="${c.id}">${escHtml(c.name_fa)}</option>`).join("")}</select></div>
        <div class="field"><label>سطح</label><select name="finish"><option value="پولیش">پولیش</option><option value="مات">مات</option></select></div>
        <div class="field"><label>رنگ</label><input type="text" name="color_fa" /></div>
        <div class="field full"><label>آدرس تصویر اصلی (/media/... یا /media/d1/...)</label><input type="text" name="main_image_url" value="/media/santorini-gold-lifestyle-01.jpg" /></div>
        <div class="field full"><label>توضیحات</label><textarea name="description_fa" rows="2"></textarea></div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">ذخیره محصول</button>
    </form>
  </div>
  <div class="card card-pad" style="overflow-x:auto;">
    <h2 style="margin:0 0 12px;">لیست محصولات (${(prods.results || []).length})</h2>
    <table class="admin-table">
      <thead><tr><th>عنوان</th><th>کد</th><th>برند</th><th>ابعاد</th><th>عملیات</th></tr></thead>
      <tbody>
        ${(prods.results || [])
          .map(
            (p: any) => `<tr>
              <td><a href="/product/${escAttr(p.slug)}" target="_blank">${escHtml(p.title_fa)}</a></td>
              <td>${escHtml(p.code)}</td>
              <td>${escHtml(p.brand_name || "—")}</td>
              <td>${escHtml(p.size_label)}</td>
              <td>
                <form method="POST" action="/admin/products" style="display:inline;">
                  <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
                  <input type="hidden" name="action" value="delete" />
                  <input type="hidden" name="id" value="${p.id}" />
                  <button type="submit" class="btn btn-ghost btn-sm" onclick="return confirm('حذف شود؟')">حذف</button>
                </form>
              </td>
            </tr>`
          )
          .join("")}
      </tbody>
    </table>
  </div>`;
  return htmlResponse(renderAdminShell("محصولات", "products", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });

  const action = String(fd.get("action") || "");
  if (action === "delete") {
    await env.DB.prepare("DELETE FROM products WHERE id = ?1").bind(Number(fd.get("id") || 0)).run();
  } else if (action === "create") {
    const titleFa = String(fd.get("title_fa") || "").trim();
    const rawSlug = String(fd.get("slug") || "").trim() || `${titleFa}-${Date.now()}`;
    const slug = slugify(rawSlug) || `p-${Date.now()}`;
    const imgUrl = safeUrl(fd.get("main_image_url"), "/assets/logo.webp");
    await env.DB.prepare(
      `INSERT INTO products (slug, code, title_fa, brand_id, category_id, size_label, finish, color_fa, main_image_url, short_desc_fa, description_fa, is_active)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, 1)`
    )
      .bind(
        slug,
        String(fd.get("code") || "").trim(),
        titleFa,
        Number(fd.get("brand_id") || 0) || null,
        Number(fd.get("category_id") || 0) || null,
        String(fd.get("size_label") || "").trim(),
        String(fd.get("finish") || "").trim(),
        String(fd.get("color_fa") || "").trim(),
        imgUrl,
        titleFa,
        String(fd.get("description_fa") || "").trim()
      )
      .run();
  }
  return new Response(null, { status: 302, headers: { Location: "/admin/products" } });
};
