import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, slugify, timingSafeEqual } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const rows = (await env.DB.prepare("SELECT * FROM brands ORDER BY is_exclusive DESC, sort_order ASC").all<any>()).results || [];

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <h2 style="margin:0 0 12px;">افزودن برند همکار</h2>
    <form method="POST" action="/admin/brands">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <input type="hidden" name="action" value="create" />
      <div class="form-grid">
        <div class="field"><label>نام فارسی *</label><input type="text" name="name_fa" required /></div>
        <div class="field"><label>نام انگلیسی</label><input type="text" name="name_en" /></div>
        <div class="field"><label>اسلاگ</label><input type="text" name="slug" /></div>
        <div class="field"><label>نمایندگی انحصاری؟</label><select name="is_exclusive"><option value="0">خیر</option><option value="1">بله</option></select></div>
        <div class="field full"><label>شعار / معرفی کوتاه</label><input type="text" name="tagline_fa" /></div>
        <div class="field full"><label>توضیحات</label><textarea name="description_fa" rows="2"></textarea></div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">ذخیره برند</button>
    </form>
  </div>
  <div class="card card-pad" style="overflow-x:auto;">
    <table class="admin-table">
      <thead><tr><th>نام</th><th>اسلاگ</th><th>وضعیت</th><th>عملیات</th></tr></thead>
      <tbody>
        ${rows.map((b: any) => `<tr><td>${escHtml(b.name_fa)}</td><td>${escHtml(b.slug)}</td><td>${b.is_exclusive ? "انحصاری" : "همکار"}</td><td><form method="POST" action="/admin/brands"><input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" /><input type="hidden" name="action" value="delete" /><input type="hidden" name="id" value="${b.id}" /><button class="btn btn-ghost btn-sm" type="submit">حذف</button></form></td></tr>`).join("")}
      </tbody>
    </table>
  </div>`;
  return htmlResponse(renderAdminShell("برندها", "brands", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });
  if (fd.get("action") === "delete") {
    await env.DB.prepare("DELETE FROM brands WHERE id = ?1").bind(Number(fd.get("id") || 0)).run();
  } else {
    const nameFa = String(fd.get("name_fa") || "").trim();
    const slug = slugify(String(fd.get("slug") || nameFa)) || `brand-${Date.now()}`;
    await env.DB.prepare(
      "INSERT OR REPLACE INTO brands (slug, name_fa, name_en, tagline_fa, description_fa, is_exclusive) VALUES (?1, ?2, ?3, ?4, ?5, ?6)"
    )
      .bind(slug, nameFa, String(fd.get("name_en") || ""), String(fd.get("tagline_fa") || ""), String(fd.get("description_fa") || ""), Number(fd.get("is_exclusive") || 0))
      .run();
  }
  return new Response(null, { status: 302, headers: { Location: "/admin/brands" } });
};
