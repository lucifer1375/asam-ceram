import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, randomHex, safeUrl, slugify, timingSafeEqual, uint8ToBase64 } from "../_lib/security";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 700 * 1024;
const redirect = (location: string) => new Response(null, { status: 302, headers: { Location: location } });

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return redirect("/admin/login");
  const s = await loadSettings(env.DB);
  const url = new URL(request.url);
  const editId = Number(url.searchParams.get("edit") || 0);
  const alert = url.searchParams.get("ok")
    ? '<div class="alert alert-ok">تغییرات محصول با موفقیت ذخیره شد.</div>'
    : url.searchParams.get("err")
    ? `<div class="alert alert-err">${escHtml(url.searchParams.get("err"))}</div>`
    : "";

  const [prods, brands, cats, editing] = await Promise.all([
    env.DB.prepare("SELECT p.id, p.slug, p.code, p.title_fa, p.size_label, p.finish, b.name_fa as brand_name FROM products p LEFT JOIN brands b ON b.id=p.brand_id ORDER BY p.id DESC LIMIT 80").all<any>(),
    env.DB.prepare("SELECT id, name_fa FROM brands ORDER BY sort_order ASC").all<any>(),
    env.DB.prepare("SELECT id, name_fa FROM categories ORDER BY sort_order ASC").all<any>(),
    editId ? env.DB.prepare("SELECT * FROM products WHERE id = ?1").bind(editId).first<any>() : Promise.resolve(null),
  ]);

  const e = editing || {};
  const isEdit = Boolean(editing);

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
      <h2 style="margin:0;">${isEdit ? `ویرایش محصول: ${escHtml(e.title_fa)}` : "افزودن محصول جدید"}</h2>
      ${isEdit ? '<a href="/admin/products" class="btn btn-outline btn-sm">انصراف / محصول جدید</a>' : ""}
    </div>
    ${alert}
    <form method="POST" action="/admin/products" enctype="multipart/form-data">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <input type="hidden" name="action" value="${isEdit ? "update" : "create"}" />
      ${isEdit ? `<input type="hidden" name="id" value="${e.id}" />` : ""}
      <div class="form-grid">
        <div class="field"><label>عنوان فارسی *</label><input type="text" name="title_fa" required value="${escAttr(e.title_fa || "")}" /></div>
        <div class="field"><label>کد محصول</label><input type="text" name="code" value="${escAttr(e.code || "")}" /></div>
        <div class="field"><label>اسلاگ انگلیسی (اختیاری)</label><input type="text" name="slug" value="${escAttr(e.slug || "")}" /></div>
        <div class="field"><label>ابعاد</label><input type="text" name="size_label" value="${escAttr(e.size_label || "120×120 سانتی‌متر")}" /></div>
        <div class="field"><label>برند</label><select name="brand_id">${(brands.results || []).map((b: any) => `<option value="${b.id}" ${Number(e.brand_id) === Number(b.id) ? "selected" : ""}>${escHtml(b.name_fa)}</option>`).join("")}</select></div>
        <div class="field"><label>دسته‌بندی</label><select name="category_id">${(cats.results || []).map((c: any) => `<option value="${c.id}" ${Number(e.category_id) === Number(c.id) ? "selected" : ""}>${escHtml(c.name_fa)}</option>`).join("")}</select></div>
        <div class="field"><label>سطح</label><select name="finish"><option value="پولیش" ${(e.finish || "") === "پولیش" ? "selected" : ""}>پولیش</option><option value="مات" ${(e.finish || "") === "مات" ? "selected" : ""}>مات</option></select></div>
        <div class="field"><label>رنگ</label><input type="text" name="color_fa" value="${escAttr(e.color_fa || "")}" /></div>
        <div class="field full">
          <label>آپلود عکس جدید محصول (JPG/PNG/WebP • حداکثر ۷۰۰ کیلوبایت — ذخیره خودکار در D1)</label>
          <input type="file" name="image_file" accept="image/jpeg,image/png,image/webp" />
        </div>
        <div class="field full">
          <label>آدرس تصویر فعلی / دستی</label>
          <input type="text" name="main_image_url" value="${escAttr(e.main_image_url || "/media/santorini-gold-lifestyle-01.jpg")}" />
        </div>
        <div class="field full"><label>توضیحات</label><textarea name="description_fa" rows="3">${escHtml(e.description_fa || "")}</textarea></div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">${isEdit ? "ذخیره تغییرات" : "ذخیره محصول"}</button>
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
              <td style="white-space:nowrap;">
                <a href="/admin/products?edit=${p.id}" class="btn btn-outline btn-sm">ویرایش</a>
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
  if (!session) return redirect("/admin/login");
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });

  const action = String(fd.get("action") || "");
  if (action === "delete") {
    await env.DB.prepare("DELETE FROM products WHERE id = ?1").bind(Number(fd.get("id") || 0)).run();
    return redirect("/admin/products?ok=1");
  }

  const titleFa = String(fd.get("title_fa") || "").trim();
  const rawSlug = String(fd.get("slug") || "").trim() || `${titleFa}-${Date.now()}`;
  const slug = slugify(rawSlug) || `p-${Date.now()}`;
  let imgUrl = safeUrl(fd.get("main_image_url"), "/assets/logo.webp");

  const file = fd.get("image_file");
  if (file && typeof file !== "string" && (file as File).size > 0) {
    const f = file as File;
    if (!ALLOWED_MIMES.has(f.type)) {
      return redirect("/admin/products?err=" + encodeURIComponent("فرمت عکس مجاز نیست (فقط JPG/PNG/WebP)."));
    }
    if (f.size > MAX_BYTES) {
      return redirect("/admin/products?err=" + encodeURIComponent("حجم عکس باید کمتر از ۷۰۰ کیلوبایت باشد."));
    }
    const id = randomHex(8);
    const buf = new Uint8Array(await f.arrayBuffer());
    const b64 = uint8ToBase64(buf);
    await env.DB.prepare(
      "INSERT INTO media_blobs (id, filename, mime_type, size_bytes, data_base64, alt_fa) VALUES (?1, ?2, ?3, ?4, ?5, ?6)"
    )
      .bind(id, f.name.slice(0, 120), f.type, f.size, b64, titleFa.slice(0, 160))
      .run();
    imgUrl = `/media/d1/${id}`;
  }

  if (action === "update") {
    const id = Number(fd.get("id") || 0);
    await env.DB.prepare(
      `UPDATE products
       SET slug=?1, code=?2, title_fa=?3, brand_id=?4, category_id=?5, size_label=?6, finish=?7, color_fa=?8, main_image_url=?9, short_desc_fa=?10, description_fa=?11, updated_at=strftime('%Y-%m-%dT%H:%M:%SZ','now')
       WHERE id=?12`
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
        String(fd.get("description_fa") || "").trim(),
        id
      )
      .run();
    return redirect("/admin/products?ok=1");
  }

  if (action === "create") {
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
    return redirect("/admin/products?ok=1");
  }
  return redirect("/admin/products");
};