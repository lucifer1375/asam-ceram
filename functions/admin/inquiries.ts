import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, timingSafeEqual } from "../_lib/security";
import { formatJalali } from "../_lib/jalali";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const rows = (await env.DB.prepare("SELECT * FROM inquiries ORDER BY id DESC LIMIT 100").all<any>()).results || [];

  const content = `
  <div class="card card-pad" style="overflow-x:auto;">
    <h2 style="margin:0 0 12px;">استعلام‌های قیمت و تماس‌ها (${rows.length})</h2>
    <table class="admin-table">
      <thead><tr><th>نام</th><th>تلفن</th><th>شهر</th><th>محصول</th><th>متراژ</th><th>تاریخ</th><th>وضعیت</th></tr></thead>
      <tbody>
        ${rows.map((r: any) => `<tr>
          <td>${escHtml(r.full_name)}</td>
          <td style="direction:ltr;">${escHtml(r.phone)}</td>
          <td>${escHtml(r.city)}</td>
          <td>${escHtml(r.product_slug || "—")}</td>
          <td>${escHtml(r.area_sqm || "—")}</td>
          <td>${escHtml(formatJalali(r.created_at))}</td>
          <td>
            <form method="POST" action="/admin/inquiries" style="display:flex;gap:4px;">
              <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
              <input type="hidden" name="id" value="${r.id}" />
              <select name="status" onchange="this.form.submit()">
                <option value="new" ${r.status === "new" ? "selected" : ""}>جدید</option>
                <option value="contacted" ${r.status === "contacted" ? "selected" : ""}>تماس گرفته شد</option>
                <option value="done" ${r.status === "done" ? "selected" : ""}>تکمیل</option>
              </select>
            </form>
          </td>
        </tr>`).join("")}
      </tbody>
    </table>
  </div>`;
  return htmlResponse(renderAdminShell("استعلام‌ها", "inquiries", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });
  const status = ["new", "contacted", "done"].includes(String(fd.get("status"))) ? String(fd.get("status")) : "new";
  await env.DB.prepare("UPDATE inquiries SET status = ?1 WHERE id = ?2").bind(status, Number(fd.get("id") || 0)).run();
  return new Response(null, { status: 302, headers: { Location: "/admin/inquiries" } });
};
