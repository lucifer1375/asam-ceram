import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { getAdminSession, renderAdminShell } from "../_lib/admin-auth";
import { escAttr, escHtml, htmlResponse } from "../_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (!session) return new Response(null, { status: 302, headers: { Location: "/admin/login" } });
  const s = await loadSettings(env.DB);

  const [p, b, bl, inqNew, inqAll, lk, mb, sn, pv14Res, topPagesRes, brandDistRes, latestInqRes] = await Promise.all([
    env.DB.prepare("SELECT COUNT(*) as c FROM products").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM brands").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM blog_posts").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM inquiries WHERE status='new'").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM inquiries").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM internal_links WHERE is_active=1").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM media_blobs").first<{ c: number }>(),
    env.DB.prepare("SELECT COUNT(*) as c FROM update_snapshots").first<{ c: number }>(),
    env.DB.prepare("SELECT day, SUM(views) as total FROM page_views_daily WHERE day >= date('now','-13 day') GROUP BY day ORDER BY day ASC").all<any>().catch(() => ({ results: [] })),
    env.DB.prepare("SELECT path, SUM(views) as total FROM page_views_daily WHERE day >= date('now','-30 day') GROUP BY path ORDER BY total DESC LIMIT 8").all<any>().catch(() => ({ results: [] })),
    env.DB.prepare("SELECT b.name_fa, b.slug, COUNT(p.id) as cnt FROM brands b LEFT JOIN products p ON p.brand_id = b.id AND p.is_active = 1 GROUP BY b.id ORDER BY cnt DESC, b.sort_order ASC").all<any>().catch(() => ({ results: [] })),
    env.DB.prepare("SELECT id, full_name, phone, city, area_sqm, status, created_at FROM inquiries ORDER BY id DESC LIMIT 5").all<any>().catch(() => ({ results: [] })),
  ]);

  // Build 14-day series
  const pvMap = new Map<string, number>();
  for (const r of pv14Res.results || []) pvMap.set(String(r.day), Number(r.total || 0));
  const days: { day: string; label: string; views: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const iso = d.toISOString().slice(0, 10);
    const label = iso.slice(5).replace("-", "/");
    days.push({ day: iso, label, views: pvMap.get(iso) || 0 });
  }
  const total14 = days.reduce((acc, x) => acc + x.views, 0);
  const maxViews = Math.max(1, ...days.map((x) => x.views));

  const brandRows = brandDistRes.results || [];
  const maxBrand = Math.max(1, ...brandRows.map((r: any) => Number(r.cnt || 0)));
  const topPages = topPagesRes.results || [];
  const latestInq = latestInqRes.results || [];

  const statusBadge = (st: string) =>
    st === "new"
      ? '<span class="badge">جدید</span>'
      : `<span class="badge badge-ok">${escHtml(st)}</span>`;

  const kpi = (href: string, num: string | number, label: string) =>
    `<a href="${href}" class="trust-item" style="text-decoration:none;color:inherit;transition:0.2s;">
      <span class="trust-num">${escHtml(num)}</span>
      <span class="trust-label">${escHtml(label)}</span>
    </a>`;

  const content = `
  <div class="card card-pad" style="margin-bottom:18px;">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:18px;">
      <div>
        <h1 style="margin:0;font-size:1.4rem;">داشبورد مدیریت آسام سرام</h1>
        <small style="color:var(--text-muted);">D1 Only (بدون R2) • نسخه محتوا: ${escHtml(s.content_version || "1.0.0")} • بازدید ۱۴ روز اخیر: ${total14}</small>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a href="/admin/products" class="btn btn-outline btn-sm">+ محصول جدید</a>
        <a href="/admin/updater" class="btn btn-primary btn-sm">باز کردن Updater زنده</a>
      </div>
    </div>
    <div class="grid-4">
      ${kpi("/admin/products", p?.c || 0, "محصولات")}
      ${kpi("/admin/inquiries", inqNew?.c || 0, `استعلام جدید (کل: ${inqAll?.c || 0})`)}
      ${kpi("/admin/brands", b?.c || 0, "برندها و کارخانه‌ها")}
      ${kpi("/admin/blog", bl?.c || 0, "مقالات")}
      ${kpi("/admin/links", lk?.c || 0, "قوانین لینک داخلی")}
      ${kpi("/admin/media", mb?.c || 0, "رسانه‌های D1")}
      ${kpi("/admin/updater", sn?.c || 0, "اسنپ‌شات بازگشت")}
      ${kpi("/admin", total14, "بازدید ۱۴ روز اخیر")}
    </div>
  </div>

  <div class="card card-pad" style="margin-bottom:18px;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h2 style="margin:0;font-size:1.1rem;">نمودار بازدید ۱۴ روز اخیر</h2>
      <small style="color:var(--text-muted);">مجموع: ${total14} بازدید</small>
    </div>
    <div style="display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:6px;align-items:end;height:150px;padding-top:16px;border-bottom:1px solid var(--border);">
      ${days
        .map((d) => {
          const pct = Math.max(4, Math.round((d.views / maxViews) * 100));
          return `<div title="${escAttr(d.day + ': ' + d.views + ' بازدید')}" style="display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%;gap:4px;">
            <small style="font-size:0.68rem;color:var(--text-muted);">${d.views || ""}</small>
            <div style="width:100%;height:${pct}%;min-height:4px;border-radius:6px 6px 2px 2px;background:linear-gradient(180deg,var(--gold-light),var(--gold));opacity:${d.views ? 1 : 0.25};"></div>
          </div>`;
        })
        .join("")}
    </div>
    <div style="display:grid;grid-template-columns:repeat(14,minmax(0,1fr));gap:6px;margin-top:6px;text-align:center;">
      ${days.map((d, i) => `<small style="font-size:0.62rem;color:var(--text-muted);">${i % 2 === 0 || i === 13 ? d.label : ""}</small>`).join("")}
    </div>
  </div>

  <div class="grid-2" style="gap:18px;margin-bottom:18px;">
    <div class="card card-pad">
      <h2 style="margin:0 0 12px;font-size:1.05rem;">توزیع محصولات هر کارخانه</h2>
      ${brandRows
        .map((r: any) => {
          const cnt = Number(r.cnt || 0);
          const w = Math.round((cnt / maxBrand) * 100);
          return `<a href="/brand/${escAttr(r.slug)}" target="_blank" style="display:block;margin-bottom:10px;text-decoration:none;color:inherit;">
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:4px;">
              <span>${escHtml(r.name_fa)}</span><strong>${cnt}</strong>
            </div>
            <div style="height:7px;border-radius:99px;background:var(--surface-2);overflow:hidden;">
              <div style="height:100%;width:${w}%;background:linear-gradient(90deg,var(--gold),var(--gold-light));border-radius:99px;"></div>
            </div>
          </a>`;
        })
        .join("")}
    </div>

    <div class="card card-pad">
      <h2 style="margin:0 0 12px;font-size:1.05rem;">پربازدیدترین صفحات (۳۰ روز اخیر)</h2>
      ${
        topPages.length
          ? topPages
              .map(
                (r: any) => `<div style="display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid var(--border);font-size:0.86rem;">
                  <a href="${escAttr(r.path)}" target="_blank" style="direction:ltr;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escHtml(r.path)}</a>
                  <strong style="color:var(--gold);flex-shrink:0;">${escHtml(r.total)}</strong>
                </div>`
              )
              .join("")
          : '<p style="color:var(--text-muted);font-size:0.88rem;margin:0;">آمار بازدید از همین لحظه شروع به ثبت شدن می‌کند و با هر بازدید جدید اینجا نمایش داده می‌شود.</p>'
      }
    </div>
  </div>

  <div class="card card-pad" style="overflow-x:auto;">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
      <h2 style="margin:0;font-size:1.05rem;">آخرین استعلام‌های ثبت‌شده</h2>
      <a href="/admin/inquiries" class="btn btn-outline btn-sm">مشاهده همه</a>
    </div>
    ${
      latestInq.length
        ? `<table class="admin-table">
            <thead><tr><th>نام</th><th>شماره تماس</th><th>شهر</th><th>متراژ</th><th>وضعیت</th></tr></thead>
            <tbody>
              ${latestInq
                .map(
                  (r: any) => `<tr>
                    <td>${escHtml(r.full_name)}</td>
                    <td style="direction:ltr;text-align:right;"><a href="tel:${escAttr(r.phone)}">${escHtml(r.phone)}</a></td>
                    <td>${escHtml(r.city || "—")}</td>
                    <td>${r.area_sqm ? escHtml(r.area_sqm) + " متر" : "—"}</td>
                    <td>${statusBadge(String(r.status || "new"))}</td>
                  </tr>`
                )
                .join("")}
            </tbody>
          </table>`
        : '<p style="color:var(--text-muted);font-size:0.88rem;margin:0;">هنوز استعلامی ثبت نشده است.</p>'
    }
  </div>`;

  return htmlResponse(renderAdminShell("داشبورد", "dashboard", session, s, content));
};