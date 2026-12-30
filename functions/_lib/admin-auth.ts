import { escHtml, parseCookies, sha256Hex } from "./security";
import { renderLayout } from "./layout";

export interface AdminSession {
  userId: number;
  username: string;
  csrfToken: string;
  tokenHash: string;
}

export async function getAdminUserCount(db: D1Database): Promise<number> {
  try {
    const row = await db.prepare("SELECT COUNT(*) as cnt FROM admin_users").first<{ cnt: number }>();
    return Number(row?.cnt || 0);
  } catch {
    return 0;
  }
}

export async function getAdminSession(request: Request, db: D1Database): Promise<AdminSession | null> {
  const cookies = parseCookies(request.headers.get("Cookie"));
  const rawToken = cookies["asam_session"];
  if (!rawToken) return null;
  const tokenHash = await sha256Hex(rawToken);
  try {
    const row = await db
      .prepare(
        `SELECT s.user_id, s.csrf_token, s.token_hash, s.expires_at, u.username
         FROM admin_sessions s
         JOIN admin_users u ON u.id = s.user_id
         WHERE s.token_hash = ?1`
      )
      .bind(tokenHash)
      .first<{
        user_id: number;
        csrf_token: string;
        token_hash: string;
        expires_at: string;
        username: string;
      }>();
    if (!row) return null;
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await db.prepare("DELETE FROM admin_sessions WHERE token_hash = ?1").bind(tokenHash).run();
      return null;
    }
    return {
      userId: row.user_id,
      username: row.username,
      csrfToken: row.csrf_token,
      tokenHash: row.token_hash,
    };
  } catch {
    return null;
  }
}

export function renderAdminShell(
  title: string,
  active: string,
  session: AdminSession,
  settings: Record<string, string>,
  contentHtml: string
): string {
  const links = [
    ["dashboard", "/admin", "داشبورد"],
    ["products", "/admin/products", "محصولات"],
    ["brands", "/admin/brands", "برندها"],
    ["blog", "/admin/blog", "مقالات راهنما"],
    ["inquiries", "/admin/inquiries", "استعلام‌ها"],
    ["links", "/admin/links", "لینک‌سازی داخلی"],
    ["media", "/admin/media", "رسانه‌های D1 (بدون R2)"],
    ["settings", "/admin/settings", "تنظیمات و CV"],
    ["updater", "/admin/updater", "به‌روزرسان زنده (Updater)"],
  ];
  const body = `
  <div class="container">
    <div class="admin-shell">
      <aside class="admin-nav">
        <div style="padding:8px 10px 12px;border-bottom:1px solid var(--border);margin-bottom:6px;">
          <strong style="display:block;">پنل مدیریت آسام سرام</strong>
          <small style="color:var(--text-muted);">کاربر: ${escHtml(session.username)} • D1 Only</small>
        </div>
        ${links
          .map(
            ([key, href, label]) =>
              `<a href="${href}" class="${active === key ? "active" : ""}">${label}</a>`
          )
          .join("")}
        <form method="POST" action="/admin/logout" style="margin-top:10px;">
          <input type="hidden" name="csrf" value="${escHtml(session.csrfToken)}" />
          <button type="submit" class="btn btn-outline btn-sm" style="width:100%;">خروج از پنل</button>
        </form>
      </aside>
      <section>${contentHtml}</section>
    </div>
  </div>`;

  return renderLayout({
    title: `${title} | پنل مدیریت آسام سرام`,
    settings,
    activeNav: "admin",
    body,
  });
}
