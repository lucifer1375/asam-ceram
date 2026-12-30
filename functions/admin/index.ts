import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escHtml, htmlResponse } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);

  const [p, b, bl, inq, lk, mb, sn] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) as c FROM products").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM brands").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM blog_posts").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM inquiries WHERE status='new'").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM internal_links WHERE is_active=1").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM media_blobs").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM update_snapshots").first<{ c: number }>(),
  ]);

  const content = `
  <div class="card card-pad">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:18px;">
      <div>
        <h1 style="margin:0;font-size:1.4rem;">داشبورد مدیریت آسام سرام</h1>
        <small style="color:var(--text-muted);">معماری ذخیره‌سازی: D1 Only (بدون R2) • نسخه محتوا: ${escHtml(s.content_version || "1.0.0")}</small>
      </div>
      <a href="/admin/updater" class="btn btn-primary btn-sm">باز کردن Updater زنده</a>
    </div>
    <div class="grid-4">
      <div class="trust-item"><span class="trust-num">${escHtml(p?.c || 0)}</span><span class="trust-label">محصولات</span></div>
      <div class="trust-item"><span class="trust-num">${escHtml(inq?.c || 0)}</span><span class="trust-label">استعلام جدید</span></div>
      <div class="trust-item"><span class="trust-num">${escHtml(b?.c || 0)}</span><span class="trust-label">برندها</span></div>
      <div class="trust-item"><span class="trust-num">${escHtml(bl?.c || 0)}</span><span class="trust-label">مقالات</span></div>
      <div class="trust-item"><span class="trust-num">${escHtml(lk?.c || 0)}</span><span class="trust-label">قوانین لینک داخلی</span></div>
      <div class="trust-item"><span class="trust-num">${escHtml(mb?.c || 0)}</span><span class="trust-label">رسانه‌های D1</span></div>
      <div class="trust-item"><span class="trust-num">${escHtml(sn?.c || 0)}</span><span class="trust-label">اسنپ‌شات بازگشت</span></div>
      <div class="trust-item"><span class="trust-num">68</span><span class="trust-label">تصویر استاتیک CDN</span></div>
    </div>
  </div>`;

  return htmlResponse(renderAdminShell("داشبورد", "dashboard", session, s, content));
};
