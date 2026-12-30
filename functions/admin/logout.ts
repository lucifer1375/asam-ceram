import type { Env } from "../_lib/env";
import { getAdminSession } from "../_lib/admin-auth";
import { clearSessionCookie, timingSafeEqual } from "../_lib/security";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const session = await getAdminSession(request, env.DB);
  if (session) {
    const fd = await request.formData();
    const csrf = String(fd.get("csrf") || "");
    if (timingSafeEqual(csrf, session.csrfToken)) {
      await env.DB.prepare("DELETE FROM admin_sessions WHERE token_hash = ?1").bind(session.tokenHash).run();
    }
  }
  const isHttps = new URL(request.url).protocol === "https:";
  return new Response(null, {
    status: 302,
    headers: { Location: "/admin/login", "Set-Cookie": clearSessionCookie(isHttps) },
  });
};
