import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { renderLayout } from "../_lib/layout";
import { getAdminUserCount } from "../_lib/admin-auth";
import {
  buildSessionCookie,
  hashPasswordPBKDF2,
  htmlResponse,
  randomHex,
  sha256Hex,
  timingSafeEqual,
} from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const s = await loadSettings(env.DB);
  const count = await getAdminUserCount(env.DB);
  if (count === 0) return new Response(null, { status: 302, headers: { Location: "/admin/setup" } });
  const url = new URL(request.url);
  const notice = url.searchParams.get("setup") === "ok"
    ? '<div class="alert alert-ok">حساب مدیر ساخته شد. اکنون وارد شوید.</div>'
    : url.searchParams.get("err") === "1"
    ? '<div class="alert alert-err">نام کاربری یا رمز عبور اشتباه است.</div>'
    : "";

  const body = `
  <section class="container" style="padding:48px 0;max-width:440px;">
    <div class="card card-pad">
      <span class="badge">ورود امن</span>
      <h1 style="margin:10px 0 12px;font-size:1.45rem;">پنل مدیریت آسام سرام</h1>
      ${notice}
      <form method="POST" action="/admin/login" style="display:flex;flex-direction:column;gap:12px;">
        <div class="field"><label>نام کاربری</label><input type="text" name="username" required /></div>
        <div class="field"><label>رمز عبور</label><input type="password" name="password" required /></div>
        <button type="submit" class="btn btn-primary">ورود به پنل</button>
      </form>
    </div>
  </section>`;
  return htmlResponse(renderLayout({ title: "ورود به پنل مدیریت | آسام سرام", settings: s, body }));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const fd = await request.formData();
  const username = String(fd.get("username") || "").trim();
  const password = String(fd.get("password") || "");
  const user = await env.DB.prepare(
    "SELECT id, username, password_hash, password_salt FROM admin_users WHERE username = ?1"
  )
    .bind(username)
    .first<{ id: number; username: string; password_hash: string; password_salt: string }>();

  if (!user) return new Response(null, { status: 302, headers: { Location: "/admin/login?err=1" } });
  const { hash } = await hashPasswordPBKDF2(password, user.password_salt);
  if (!timingSafeEqual(hash, user.password_hash)) return new Response(null, { status: 302, headers: { Location: "/admin/login?err=1" } });

  const rawToken = randomHex(32);
  const tokenHash = await sha256Hex(rawToken);
  const csrf = randomHex(16);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

  await env.DB.prepare(
    "INSERT INTO admin_sessions (token_hash, user_id, csrf_token, expires_at) VALUES (?1, ?2, ?3, ?4)"
  )
    .bind(tokenHash, user.id, csrf, expiresAt)
    .run();

  const isHttps = new URL(request.url).protocol === "https:";
  return new Response(null, {
    status: 302,
    headers: {
      Location: "/admin",
      "Set-Cookie": buildSessionCookie(rawToken, 7 * 24 * 60 * 60, isHttps),
    },
  });
};
