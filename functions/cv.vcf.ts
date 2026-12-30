import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const p1 = (s.phone_1 || "09137795454").replace(/[^0-9+]/g, "");
  const p2 = (s.phone_2 || "09138537405").replace(/[^0-9+]/g, "");
  const vcf = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:دهقانی;آسام سرام;;;",
    "FN:بازرگانی کاشی و سرامیک آسام سرام (دهقانی)",
    "ORG:شرکت بازرگانی کاشی و سرامیک آسام سرام",
    `TEL;TYPE=CELL,VOICE:${p1}`,
    `TEL;TYPE=WORK,VOICE:${p2}`,
    `URL:${s.site_url || "https://asam-ceram.ir"}`,
    `URL:${s.cv_url || "https://cv.asam-ceram.ir"}`,
    `ADR;TYPE=WORK:;;Yazd - ${s.yazd_maps_url || "https://maps.app.goo.gl/GuFXJba5yJFpvX1t9"};Yazd;;;Iran`,
    `ADR;TYPE=WORK:;;${s.qeshm_address || "X767+7M7, Qeshm, Iran"};Qeshm;;;Iran`,
    `NOTE:نمایندگی انحصاری چسب کاشی کیجا (KIJA) | اینستاگرام: ${s.instagram_handle || "dehghani.ceram"} | ساعت کاری تهران: ${s.hours_morning || "08:00-14:00"} و ${s.hours_evening || "16:30-22:30"}`,
    "END:VCARD",
  ].join("\r\n");

  return new Response(vcf, {
    headers: {
      "Content-Type": "text/vcard; charset=utf-8",
      "Content-Disposition": 'attachment; filename="asam-ceram-dehghani.vcf"',
      "Cache-Control": "public, max-age=3600",
    },
  });
};
