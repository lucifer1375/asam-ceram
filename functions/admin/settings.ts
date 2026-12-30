import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, htmlResponse, timingSafeEqual } from "../_lib/security";

const EDITABLE_KEYS: Array<[string, string]> = [
  ["site_name", "نام کامل شرکت"],
  ["site_short_name", "نام کوتاه برند"],
  ["hero_title", "تیتر اصلی صفحه اول (Hero)"],
  ["hero_subtitle", "زیرتیتر صفحه اول"],
  ["phone_1", "تلفن اول"],
  ["phone_2", "تلفن دوم"],
  ["instagram_handle", "آیدی اینستاگرام"],
  ["instagram_url", "لینک اینستاگرام"],
  ["whatsapp_url", "لینک گروه واتساپ"],
  ["cv_url", "آدرس ساب‌دامین کارت ویزیت"],
  ["yazd_label", "عنوان شعبه یزد"],
  ["yazd_maps_url", "لینک گوگل مپ یزد"],
  ["qeshm_address", "آدرس شعبه قشم"],
  ["hours_morning", "ساعت کاری صبح"],
  ["hours_evening", "ساعت کاری عصر"],
  ["partner_count", "تعداد کارخانه‌های همکار"],
  ["seo_description", "توضیحات متا (SEO)"],
];

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const ok = new URL(request.url).searchParams.get("ok") === "1" ? '<div class="alert alert-ok">تنظیمات با موفقیت ذخیره شد.</div>' : "";

  const content = `
  <div class="card card-pad">
    <h2 style="margin:0 0 12px;">تنظیمات سایت، هدر/فوتر و کارت ویزیت دیجیتال</h2>
    ${ok}
    <form method="POST" action="/admin/settings">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <div class="form-grid">
        ${EDITABLE_KEYS.map(
          ([k, label]) => `<div class="field ${k === "seo_description" || k === "hero_subtitle" ? "full" : ""}"><label>${label}</label><input type="text" name="${k}" value="${escAttr(s[k] || "")}" /></div>`
        ).join("")}
      </div>
      <button type="submit" class="btn btn-primary" style="margin-top:16px;">ذخیره تنظیمات</button>
    </form>
  </div>`;
  return htmlResponse(renderAdminShell("تنظیمات", "settings", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });
  for (const [k] of EDITABLE_KEYS) {
    if (fd.has(k)) {
      await env.DB.prepare(
        "INSERT OR REPLACE INTO site_settings (setting_key, setting_value, updated_at) VALUES (?1, ?2, strftime('%Y-%m-%dT%H:%M:%SZ','now'))"
      )
        .bind(k, String(fd.get(k) || "").trim())
        .run();
    }
  }
  return new Response(null, { status: 302, headers: { Location: "/admin/settings?ok=1" } });
};
