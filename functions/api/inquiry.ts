import type { Env } from "../_lib/env";
import { jsonResponse } from "../_lib/security";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  try {
    let payload: Record<string, unknown> = {};
    const ct = request.headers.get("Content-Type") || "";
    if (ct.includes("application/json")) {
      payload = (await request.json()) as Record<string, unknown>;
    } else {
      const fd = await request.formData();
      fd.forEach((v, k) => { payload[k] = String(v); });
    }

    const fullName = String(payload.full_name || "").trim().slice(0, 120);
    const phone = String(payload.phone || "").trim().slice(0, 32);
    const city = String(payload.city || "").trim().slice(0, 80);
    const productSlug = String(payload.product_slug || "").trim().slice(0, 240);
    const areaSqm = Math.max(0, Math.min(1000000, Number(payload.area_sqm || 0) || 0));
    const message = String(payload.message || "").trim().slice(0, 1500);

    if (!fullName || !phone) {
      return jsonResponse({ ok: false, error: "لطفاً نام و شماره تماس را وارد کنید." }, 400);
    }

    await env.DB.prepare(
      `INSERT INTO inquiries (full_name, phone, city, product_slug, area_sqm, message, status)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'new')`
    )
      .bind(fullName, phone, city, productSlug, areaSqm, message)
      .run();

    return jsonResponse({
      ok: true,
      message: "درخواست استعلام شما با موفقیت در سیستم ثبت شد. همکاران ما به‌زودی تماس می‌گیرند.",
    });
  } catch {
    return jsonResponse({ ok: false, error: "خطا در ثبت درخواست. لطفاً دوباره تلاش کنید." }, 500);
  }
};
