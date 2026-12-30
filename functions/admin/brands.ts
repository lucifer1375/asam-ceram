import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, slugify, timingSafeEqual } from "../_lib/security";

const redirect = (location: string) => new Response(null, { status: 302, headers: { Location: location } });

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return redirect("/admin/login");
  const s = await loadSettings(env.DB);
  const url = new URL(request.url);
  const editId = Number(url.searchParams.get("edit") || 0);
  const alert = url.searchParams.get("ok") ? '<div class="alert alert-ok">برند با موفقیت ذخیره شد.</div>' : "";

  const [rowsRes, editing] = await Promise.all([
    env.DB.prepare("SELECT * FROM brands ORDER BY is_exclusive DESC, sort_order ASC").all<any>(),
    editId ? env.DB.prepare("SELECT * FROM brands WHERE id = ?1").bind(editId).first<any>() : Promise.resolve(null),
  ]);
  const rows = rowsRes.results || [];
  const e = editing || {};
  const isEdit = Boolean(editing);

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px;">
      <h2 style="margin:0;">${isEdit ? `ویرایش برند: ${escHtml(e.name_fa)}` : "افزودن برند همکار"}</h2>
      ${isEdit ? '<a href="/admin/brands" class="btn btn-outline btn-sm">انصراف / برند جدید</a>' : ""}
    </div>
    ${alert}
    <form method="POST" action="/admin/brands">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <input type="hidden" name="action" value="${isEdit ? "update" : "create"}" />
      ${isEdit ? `<input type="hidden" name="id" value="${e.id}" />` : ""}
      <div class="form-grid">
        <div class="field"><label>نام فارسی *</label><input type="text" name="name_fa" required value="${escAttr(e.name_fa || "")}" /></div>
        <div class="field"><label>نام انگلیسی</label><input type="text" name="name_en" value="${escAttr(e.name_en || "")}" /></div>
        <div class="field"><label>اسلاگ</label><input type="text" name="slug" value="${escAttr(e.slug || "")}" /></div>
        <div class="field"><label>نمایندگی انحصاری؟</label><select name="is_exclusive"><option value="0" ${!e.is_exclusive ? "selected" : ""}>خیر</option><option value="1" ${e.is_exclusive ? "selected" : ""}>بله</option></select></div>
        <div class="field full"><label>شعار / معرفی کوتاه</label><input type="text" name="tagline_fa" value="${escAttr(e.tagline_fa || "")}" /></div>
        <div class="field full"><label>توضیحات</label><textarea name="description_fa" rows="2">${escHtml(e.description_fa || "")}</textarea></div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">${isEdit ? "ذخیره تغییرات" : "ذخیره برند"}</button>
    </form>
  </div>
  <div class="card card-pad" style="overflow-x:auto;">
    <table class="admin-table">
      <thead><tr><th>نام</th><th>اسلاگ</th><th>وضعیت</th><th>عملیات</th></tr></thead>
      <tbody>
        ${rows.map((b: any) => `<tr><td><a href="/brand/${escAttr(b.slug)}" target="_blank">${escHtml(b.name_fa)}</a></td><td>${escHtml(b.slug)}</td><td>${b.is_exclusive ? "انحصاری" : "همکار"}</td><td style="white-space:nowrap;"><a href="/admin/brands?edit=${b.id}" class="btn btn-outline btn-sm">ویرایش</a> <form method="POST" action="/admin/brands" style="display:inline;"><input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" /><input type="hidden" name="action" value="delete" /><input type="hidden" name="id" value="${b.id}" /><button class="btn btn-ghost btn-sm" type="submit" onclick="return confirm('حذف شود؟')">حذف</button></form></td></tr>`).join("")}
      </tbody>
    </table>
  </div>`;
  return htmlResponse(renderAdminShell("برندها", "brands", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return redirect("/admin/login");
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });

  const action = String(fd.get("action") || "");
  if (action === "delete") {
    await env.DB.prepare("DELETE FROM brands WHERE id = ?1").bind(Number(fd.get("id") || 0)).run();
    return redirect("/admin/brands?ok=1");
  }

  const nameFa = String(fd.get("name_fa") || "").trim();
  const slug = slugify(String(fd.get("slug") || nameFa)) || `brand-${Date.now()}`;
  if (action === "update") {
    await env.DB.prepare(
      "UPDATE brands SET slug=?1, name_fa=?2, name_en=?3, tagline_fa=?4, description_fa=?5, is_exclusive=?6 WHERE id=?7"
    )
      .bind(slug, nameFa, String(fd.get("name_en") || ""), String(fd.get("tagline_fa") || ""), String(fd.get("description_fa") || ""), Number(fd.get("is_exclusive") || 0), Number(fd.get("id") || 0))
      .run();
  } else {
    await env.DB.prepare(
      "INSERT OR REPLACE INTO brands (slug, name_fa, name_en, tagline_fa, description_fa, is_exclusive) VALUES (?1, ?2, ?3, ?4, ?5, ?6)"
    )
      .bind(slug, nameFa, String(fd.get("name_en") || ""), String(fd.get("tagline_fa") || ""), String(fd.get("description_fa") || ""), Number(fd.get("is_exclusive") || 0))
      .run();
  }
  return redirect("/admin/brands?ok=1");
};