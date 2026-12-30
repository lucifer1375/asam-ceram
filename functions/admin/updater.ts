import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse, randomHex, safeUrl, slugify, timingSafeEqual } from "../_lib/security";
import { formatJalali } from "../_lib/jalali";

interface UpdatePack {
  version: string;
  note?: string;
  settings?: Record<string, string>;
  internal_links?: Array<{ keyword: string; target_url: string; title_attr?: string; priority?: number }>;
  products?: Array<{
    slug: string;
    code?: string;
    title_fa: string;
    size_label?: string;
    finish?: string;
    color_fa?: string;
    main_image_url?: string;
    description_fa?: string;
  }>;
}

function validatePack(raw: any): { ok: boolean; errors: string[]; pack?: UpdatePack } {
  const errors: string[] = [];
  if (!raw || typeof raw !== "object") return { ok: false, errors: ["ساختار JSON معتبر نیست."] };
  if (!raw.version || typeof raw.version !== "string") errors.push("فیلد version الزامی است.");
  if (raw.settings && typeof raw.settings !== "object") errors.push("فیلد settings باید شیء JSON باشد.");
  if (raw.internal_links && !Array.isArray(raw.internal_links)) errors.push("فیلد internal_links باید آرایه باشد.");
  if (raw.products && !Array.isArray(raw.products)) errors.push("فیلد products باید آرایه باشد.");
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors: [], pack: raw as UpdatePack };
}

async function createSnapshot(db: D1Database, versionTag: string, note: string) {
  const [settingsRes, linksRes] = await Promise.all([
    db.prepare("SELECT setting_key, setting_value FROM site_settings").all<any>(),
    db.prepare("SELECT keyword, target_url, title_attr, priority, max_per_page, is_active FROM internal_links").all<any>(),
  ]);
  const snap = { settings: settingsRes.results || [], internal_links: linksRes.results || [] };
  const id = "snap_" + randomHex(6);
  await db
    .prepare("INSERT INTO update_snapshots (id, version_tag, note, snapshot_json) VALUES (?1, ?2, ?3, ?4)")
    .bind(id, versionTag, note, JSON.stringify(snap))
    .run();
  return id;
}

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const snaps = (await env.DB.prepare("SELECT id, version_tag, note, created_at FROM update_snapshots ORDER BY created_at DESC LIMIT 20").all<any>()).results || [];

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
      <div>
        <h2 style="margin:0;">به‌روزرسان زنده محتوا و تنظیمات (D1 Only)</h2>
        <small style="color:var(--text-muted);">بدون نیاز به ری‌دیپلوی یا R2! قبل از هر تغییر، یک اسنپ‌شات بازگشت (Rollback) داخل D1 ذخیره می‌شود.</small>
      </div>
      <span class="badge">نسخه فعلی: ${escHtml(s.content_version || "1.0.0")}</span>
    </div>
    <form method="POST" action="/admin/updater" enctype="multipart/form-data" style="margin-top:16px;">
      <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
      <div class="field" style="margin-bottom:12px;">
        <label>آپلود فایل بسته آپدیت JSON (نمونه‌ها در پوشه examples/)</label>
        <input type="file" name="pack_file" accept="application/json,.json" />
      </div>
      <div class="field" style="margin-bottom:12px;">
        <label>یا چسباندن مستقیم JSON</label>
        <textarea name="pack_json" rows="7" style="direction:ltr;font-family:monospace;" placeholder='{"version":"1.0.1","note":"به‌روزرسانی تست","settings":{"hero_title":"..."}}'></textarea>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;">
        <button type="submit" name="mode" value="dryrun" class="btn btn-outline">اعتبارسنجی و پیش‌نمایش (Dry-Run)</button>
        <button type="submit" name="mode" value="apply" class="btn btn-primary">اعمال تغییرات و ثبت اسنپ‌شات</button>
      </div>
    </form>
  </div>

  <div class="card card-pad" style="overflow-x:auto;">
    <h3 style="margin:0 0 12px;">تاریخچه اسنپ‌شات‌ها و بازگشت یک‌کلیکه (Rollback)</h3>
    <table class="admin-table">
      <thead><tr><th>نسخه</th><th>توضیح</th><th>تاریخ</th><th>عملیات</th></tr></thead>
      <tbody>
        ${snaps.map((sn: any) => `<tr>
          <td><span class="badge">${escHtml(sn.version_tag)}</span></td>
          <td>${escHtml(sn.note)}</td>
          <td>${escHtml(formatJalali(sn.created_at))}</td>
          <td>
            <form method="POST" action="/admin/updater">
              <input type="hidden" name="csrf" value="${escAttr(session.csrfToken)}" />
              <input type="hidden" name="mode" value="rollback" />
              <input type="hidden" name="snapshot_id" value="${escAttr(sn.id)}" />
              <button type="submit" class="btn btn-outline btn-sm" onclick="return confirm('بازگشت به این نسخه؟')">Rollback</button>
            </form>
          </td>
        </tr>`).join("") || '<tr><td colspan="4" style="color:var(--text-muted);">هنوز اسنپ‌شاتی ثبت نشده است.</td></tr>'}
      </tbody>
    </table>
  </div>`;

  return htmlResponse(renderAdminShell("Updater زنده", "updater", session, s, content));
};

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);
  const fd = await request.formData();
  if (!timingSafeEqual(String(fd.get("csrf") || ""), session.csrfToken)) return new Response("Bad CSRF", { status: 403 });

  const mode = String(fd.get("mode") || "dryrun");
  if (mode === "rollback") {
    const snapId = String(fd.get("snapshot_id") || "");
    const row = await env.DB.prepare("SELECT snapshot_json, version_tag FROM update_snapshots WHERE id = ?1").bind(snapId).first<{ snapshot_json: string; version_tag: string }>();
    if (!row) {
      return htmlResponse(renderAdminShell("Updater زنده", "updater", session, s, `<div class="alert alert-err">اسنپ‌شات یافت نشد.</div><a href="/admin/updater" class="btn btn-outline">بازگشت</a>`));
    }
    const snap = JSON.parse(row.snapshot_json);
    for (const item of snap.settings || []) {
      await env.DB.prepare("INSERT OR REPLACE INTO site_settings (setting_key, setting_value) VALUES (?1, ?2)").bind(item.setting_key, item.setting_value).run();
    }
    await env.DB.prepare("DELETE FROM internal_links").run();
    for (const lk of snap.internal_links || []) {
      await env.DB.prepare(
        "INSERT OR REPLACE INTO internal_links (keyword, target_url, title_attr, priority, max_per_page, is_active) VALUES (?1, ?2, ?3, ?4, ?5, ?6)"
      ).bind(lk.keyword, lk.target_url, lk.title_attr || "", lk.priority || 50, lk.max_per_page || 1, lk.is_active ?? 1).run();
    }
    return htmlResponse(renderAdminShell("Updater زنده", "updater", session, await loadSettings(env.DB), `<div class="alert alert-ok">بازگشت به اسنپ‌شات ${escHtml(row.version_tag)} با موفقیت انجام شد.</div><a href="/admin/updater" class="btn btn-primary">بازگشت به Updater</a>`));
  }

  let jsonText = String(fd.get("pack_json") || "").trim();
  const file = fd.get("pack_file");
  if (file && typeof file !== "string" && (file as File).size > 0) {
    jsonText = await (file as File).text();
  }
  let parsed: any;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return htmlResponse(renderAdminShell("Updater زنده", "updater", session, s, `<div class="alert alert-err">JSON نامعتبر است.</div><a href="/admin/updater" class="btn btn-outline">بازگشت</a>`), 400);
  }

  const check = validatePack(parsed);
  if (!check.ok || !check.pack) {
    return htmlResponse(renderAdminShell("Updater زنده", "updater", session, s, `<div class="alert alert-err">${check.errors.map(escHtml).join("<br>")}</div><a href="/admin/updater" class="btn btn-outline">بازگشت</a>`), 400);
  }
  const pack = check.pack;
  const summary = `نسخه جدید: ${pack.version} | تنظیمات: ${Object.keys(pack.settings || {}).length} | لینک‌های داخلی: ${(pack.internal_links || []).length} | محصولات: ${(pack.products || []).length}`;

  if (mode === "dryrun") {
    return htmlResponse(renderAdminShell("پیش‌نمایش آپدیت", "updater", session, s, `<div class="card card-pad"><div class="alert alert-ok">اعتبارسنجی موفق بود (Dry-Run).</div><p>${escHtml(summary)}</p><a href="/admin/updater" class="btn btn-outline">بازگشت و اعمال</a></div>`));
  }

  await createSnapshot(env.DB, s.content_version || "1.0.0", `پشتیبان خودکار قبل از ${pack.version}`);

  if (pack.settings) {
    for (const [k, v] of Object.entries(pack.settings)) {
      await env.DB.prepare("INSERT OR REPLACE INTO site_settings (setting_key, setting_value) VALUES (?1, ?2)").bind(k, String(v)).run();
    }
  }
  await env.DB.prepare("INSERT OR REPLACE INTO site_settings (setting_key, setting_value) VALUES ('content_version', ?1)").bind(pack.version).run();

  for (const lk of pack.internal_links || []) {
    const url = safeUrl(lk.target_url, "");
    if (lk.keyword && url) {
      await env.DB.prepare(
        "INSERT OR REPLACE INTO internal_links (keyword, target_url, title_attr, priority, max_per_page, is_active) VALUES (?1, ?2, ?3, ?4, 1, 1)"
      ).bind(lk.keyword, url, lk.title_attr || lk.keyword, Number(lk.priority || 70)).run();
    }
  }
  for (const p of pack.products || []) {
    if (!p.title_fa) continue;
    const slug = slugify(p.slug || p.title_fa) || `p-${Date.now()}`;
    await env.DB.prepare(
      `INSERT OR REPLACE INTO products (slug, code, title_fa, size_label, finish, color_fa, main_image_url, description_fa, short_desc_fa, is_active)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, 1)`
    ).bind(slug, p.code || "", p.title_fa, p.size_label || "", p.finish || "", p.color_fa || "", safeUrl(p.main_image_url, "/assets/logo.webp"), p.description_fa || p.title_fa, p.title_fa).run();
  }

  return htmlResponse(renderAdminShell("آپدیت انجام شد", "updater", session, await loadSettings(env.DB), `<div class="card card-pad"><div class="alert alert-ok">آپدیت نسخه ${escHtml(pack.version)} با موفقیت اعمال شد و اسنپ‌شات بازگشت ذخیره گردید.</div><p>${escHtml(summary)}</p><a href="/admin/updater" class="btn btn-primary">بازگشت به Updater</a></div>`));
};
