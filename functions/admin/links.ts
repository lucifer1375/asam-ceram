import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, safeUrl, timingSafeEqual } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const rows = (await env.DB.prepare("SELECT * FROM internal_links ORDER BY priority DESC, id DESC").all<any>()).results || [];

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <h2 style="margin:0 0 12px;">افزودن قانون لینک‌سازی داخلی خودکار</h2>
    <form method="POST" action="/admin/links">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <input type="hidden" name="action" value="create" />
      <div class="form-grid">
        <div class="field"><label>کلمه کلیدی *</label><input type="text" name="keyword" required placeholder="مثال: چسب کاشی کیجا" /></div>
        <div class="field"><label>آدرس مقصد *</label><input type="text" name="target_url" required placeholder="/brand/kija" /></div>
        <div class="field"><label>متن title</label><input type="text" name="title_attr" /></div>
        <div class="field"><label>اولویت (عدد بالاتر)</label><input type="number" name="priority" value="80" /></div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">ذخیره قانون</button>
    </form>
  </div>
  <div class="card card-pad" style="overflow-x:auto;">
    <table class="admin-table">
      <thead><tr><th>کلیدواژه</th><th>مقصد</th><th>اولویت</th><th>حذف</th></tr></thead>
      <tbody>
        ${rows.map((r: any) => `<tr><td>${escHtml(r.keyword)}</td><td style="direction:ltr;">${escHtml(r.target_url)}</td><td>${escHtml(r.priority)}</td><td><form method="POST" action="/admin/links"><input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" /><input type="hidden" name="action" value="delete" /><input type="hidden" name="id" value="${r.id}" /><button class="btn btn-ghost btn-sm" type="submit">حذف</button></form></td></tr>`).join("")}
      </tbody>
    </table>
  </div>`;
  return htmlResponse(renderAdminShell("لینک‌سازی داخلی", "links", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });
  if (fd.get("action") === "delete") {
    await env.DB.prepare("DELETE FROM internal_links WHERE id = ?1").bind(Number(fd.get("id") || 0)).run();
  } else {
    const kw = String(fd.get("keyword") || "").trim();
    const url = safeUrl(fd.get("target_url"), "");
    if (kw && url) {
      await env.DB.prepare(
        "INSERT OR REPLACE INTO internal_links (keyword, target_url, title_attr, priority, max_per_page, is_active) VALUES (?1, ?2, ?3, ?4, 1, 1)"
      )
        .bind(kw, url, String(fd.get("title_attr") || kw), Number(fd.get("priority") || 80))
        .run();
    }
  }
  return new Response(null, { status: 302, headers: { Location: "/admin/links" } });
};
