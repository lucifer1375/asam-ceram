import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, randomHex, timingSafeEqual, uint8ToBase64 } from "../_lib/security";

const ALLOWED_MIMES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 700 * 1024; // 700 KB safe D1 row limit (no R2 needed!)

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const url = new URL(request.url);
  const msg = url.searchParams.get("ok")
    ? '<div class="alert alert-ok">فایل با موفقیت در جدول D1 ذخیره شد و از مسیر /media/d1/:id در دسترس است.</div>'
    : url.searchParams.get("err")
    ? `<div class="alert alert-err">${escHtml(url.searchParams.get("err"))}</div>`
    : "";

  const rows = (await env.DB.prepare("SELECT id, filename, mime_type, size_bytes, alt_fa, created_at FROM media_blobs ORDER BY created_at DESC LIMIT 50").all<any>()).results || [];

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <h2 style="margin:0 0 6px;">آپلود تصویر جدید در D1 (کاملاً بدون R2)</h2>
    <p style="margin:0 0 12px;color:var(--text-muted);font-size:0.88rem;">فرمت‌های مجاز: JPG, PNG, WebP • حداکثر حجم: ۷۰۰ کیلوبایت (بهینه‌شده برای Cloudflare D1).</p>
    ${msg}
    <form method="POST" action="/admin/media" enctype="multipart/form-data">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <input type="hidden" name="action" value="upload" />
      <div class="form-grid">
        <div class="field"><label>فایل تصویر *</label><input type="file" name="file" accept="image/jpeg,image/png,image/webp" required /></div>
        <div class="field"><label>متن جایگزین (ALT)</label><input type="text" name="alt_fa" placeholder="نام محصول یا توضیح کوتاه" /></div>
      </div>
      <button type="submit" class="btn btn-primary btn-sm" style="margin-top:12px;">آپلود مستقیم به D1</button>
    </form>
  </div>
  <div class="card card-pad">
    <h3 style="margin:0 0 12px;">تصاویر آپلودشده در D1 (${rows.length})</h3>
    <div class="grid-4">
      ${rows.map((r: any) => `
        <div class="card" style="padding:10px;">
          <img src="/media/d1/${escAttr(r.id)}" alt="${escAttr(r.alt_fa || r.filename)}" style="width:100%;height:120px;object-fit:cover;border-radius:10px;margin-bottom:8px;" />
          <small style="display:block;direction:ltr;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">/media/d1/${escHtml(r.id)}</small>
          <small style="color:var(--text-muted);">${Math.round(Number(r.size_bytes || 0) / 1024)} KB</small>
          <div style="display:flex;gap:6px;margin-top:8px;">
            <button type="button" class="btn btn-outline btn-sm" data-copy="/media/d1/${escAttr(r.id)}">کپی لینک</button>
            <form method="POST" action="/admin/media"><input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" /><input type="hidden" name="action" value="delete" /><input type="hidden" name="id" value="${escAttr(r.id)}" /><button class="btn btn-ghost btn-sm" type="submit">حذف</button></form>
          </div>
        </div>`).join("")}
    </div>
  </div>`;
  return htmlResponse(renderAdminShell("رسانه‌های D1", "media", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });

  if (fd.get("action") === "delete") {
    await env.DB.prepare("DELETE FROM media_blobs WHERE id = ?1").bind(String(fd.get("id") || "")).run();
    return new Response(null, { status: 302, headers: { Location: "/admin/media" } });
  }

  const file = fd.get("file");
  if (!file || typeof file === "string") {
    return Response.redirect("/admin/media?err=" + encodeURIComponent("فایلی انتخاب نشده است."), 302);
  }
  const f = file as File;
  if (!ALLOWED_MIMES.has(f.type)) {
    return Response.redirect("/admin/media?err=" + encodeURIComponent("فرمت فایل مجاز نیست (فقط JPG/PNG/WebP)."), 302);
  }
  if (f.size <= 0 || f.size > MAX_BYTES) {
    return Response.redirect("/admin/media?err=" + encodeURIComponent("حجم فایل باید کمتر از ۷۰۰ کیلوبایت باشد."), 302);
  }

  const id = randomHex(8);
  const buf = new Uint8Array(await f.arrayBuffer());
  const b64 = uint8ToBase64(buf);
  await env.DB.prepare(
    "INSERT INTO media_blobs (id, filename, mime_type, size_bytes, data_base64, alt_fa) VALUES (?1, ?2, ?3, ?4, ?5, ?6)"
  )
    .bind(id, f.name.slice(0, 120), f.type, f.size, b64, String(fd.get("alt_fa") || "").slice(0, 160))
    .run();

  return new Response(null, { status: 302, headers: { Location: "/admin/media?ok=1" } });
};
