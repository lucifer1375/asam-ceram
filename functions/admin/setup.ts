import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { renderLayout } from "../_lib/layout";
import { getAdminUserCount } from "../_lib/admin-auth";
import { escHtml, hashPasswordPBKDF2, htmlResponse, timingSafeEqual } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const count = await getAdminUserCount(env.DB);
  if (count > 0) {
    return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  }
  const body = `
  <section class="container" style="padding:48px 0;max-width:480px;">
    <div class="card card-pad">
      <span class="badge">راه‌اندازی اولیه</span>
      <h1 style="margin:10px 0 6px;font-size:1.45rem;">ساخت اولین مدیر پنل آسام سرام</h1>
      <p style="margin:0 0 16px;color:var(--text-muted);font-size:0.9rem;">مقدار متغیر محیطی <code>ADMIN_SETUP_KEY</code> را که در تنظیمات Cloudflare Pages تعریف کرده‌اید وارد کنید.</p>
      <form method="POST" action="/admin/setup" style="display:flex;flex-direction:column;gap:12px;">
        <div class="field"><label>کلید راه‌اندازی (ADMIN_SETUP_KEY)</label><input type="password" name="setup_key" required /></div>
        <div class="field"><label>نام کاربری مدیر</label><input type="text" name="username" required value="admin" /></div>
        <div class="field"><label>رمز عبور قوی (حداقل ۸ کاراکتر)</label><input type="password" name="password" minlength="8" required /></div>
        <button type="submit" class="btn btn-primary">ایجاد حساب مدیر</button>
      </form>
    </div>
  </section>`;
  return htmlResponse(renderLayout({ title: "راه‌اندازی پنل مدیریت | آسام سرام", settings: s, body }));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const s = await loadSettings(env.DB);
  const count = await getAdminUserCount(env.DB);
  if (count > 0) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });

  const fd = await request.formData();
  const setupKey = String(fd.get("setup_key") || "");
  const username = String(fd.get("username") || "").trim();
  const password = String(fd.get("password") || "");
  const envKey = String(env.ADMIN_SETUP_KEY || "");

  if (!envKey || !timingSafeEqual(setupKey, envKey)) {
    const body = `<section class="container" style="padding:48px 0;max-width:480px;"><div class="card card-pad"><div class="alert alert-err">کلید راه‌اندازی نامعتبر است یا متغیر ADMIN_SETUP_KEY تنظیم نشده است.</div><a href="/admin/setup" class="btn btn-outline">تلاش مجدد</a></div></section>`;
    return htmlResponse(renderLayout({ title: "خطا | راه‌اندازی", settings: s, body }), 403);
  }
  if (!username || password.length < 8) {
    const body = `<section class="container" style="padding:48px 0;max-width:480px;"><div class="card card-pad"><div class="alert alert-err">نام کاربری الزامی و رمز عبور باید حداقل ۸ کاراکتر باشد.</div><a href="/admin/setup" class="btn btn-outline">بازگشت</a></div></section>`;
    return htmlResponse(renderLayout({ title: "خطا | راه‌اندازی", settings: s, body }), 400);
  }

  const { hash, salt } = await hashPasswordPBKDF2(password);
  await env.DB.prepare(
    "INSERT INTO admin_users (username, password_hash, password_salt, role) VALUES (?1, ?2, ?3, 'admin')"
  )
    .bind(username, hash, salt)
    .run();

  return new Response(null, { status: 302, headers: { Location: "/admin/login?setup=ok" } });
};
