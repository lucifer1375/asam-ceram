import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, safeUrl, sanitizeRichHtml, slugify, timingSafeEqual } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const rows = (await env.DB.prepare("SELECT id, slug, title_fa, published_at FROM blog_posts ORDER BY published_at DESC").all<any>()).results || [];

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <h2 style="margin:0 0 12px;">انتشار مقاله راهنما</h2>
    <form method="POST" action="/admin/blog">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <input type="hidden" name="action" value="create" />
      <div class="form-grid">
        <div class="field"><label>عنوان *</label><input type="text" name="title_fa" required /></div>
        <div class="field"><label>اسلاگ انگلیسی</label><input type="text" name="slug" /></div>
        <div class="field full"><label>تصویر کاور</label><input type="text" name="cover_image_url" value="/media/mendoza-dark-gray-spec.jpg" /></div>
        <div class="field full"><label>خلاصه</label><input type="text" name="excerpt_fa" /></div>
        <div class="field full"><label>متن مقاله (HTML مجاز امن)</label><textarea name="content_html" rows="5"></textarea></div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">انتشار</button>
    </form>
  </div>
  <div class="card card-pad" style="overflow-x:auto;">
    <table class="admin-table">
      <thead><tr><th>عنوان</th><th>اسلاگ</th><th>عملیات</th></tr></thead>
      <tbody>
        ${rows.map((p: any) => `<tr><td><a href="/blog/${escAttr(p.slug)}" target="_blank">${escHtml(p.title_fa)}</a></td><td>${escHtml(p.slug)}</td><td><form method="POST" action="/admin/blog"><input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" /><input type="hidden" name="action" value="delete" /><input type="hidden" name="id" value="${p.id}" /><button class="btn btn-ghost btn-sm" type="submit">حذف</button></form></td></tr>`).join("")}
      </tbody>
    </table>
  </div>`;
  return htmlResponse(renderAdminShell("مقالات", "blog", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });
  if (fd.get("action") === "delete") {
    await env.DB.prepare("DELETE FROM blog_posts WHERE id = ?1").bind(Number(fd.get("id") || 0)).run();
  } else {
    const title = String(fd.get("title_fa") || "").trim();
    const slug = slugify(String(fd.get("slug") || `post-${Date.now()}`));
    await env.DB.prepare(
      "INSERT OR REPLACE INTO blog_posts (slug, title_fa, excerpt_fa, content_html, cover_image_url, is_published) VALUES (?1, ?2, ?3, ?4, ?5, 1)"
    )
      .bind(slug, title, String(fd.get("excerpt_fa") || ""), sanitizeRichHtml(String(fd.get("content_html") || "")), safeUrl(fd.get("cover_image_url"), ""))
      .run();
  }
  return new Response(null, { status: 302, headers: { Location: "/admin/blog" } });
};
