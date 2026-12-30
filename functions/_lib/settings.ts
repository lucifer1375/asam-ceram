export const DEFAULT_SETTINGS: Record<string, string> = {
  site_name: "شرکت بازرگانی کاشی و سرامیک آسام سرام (دهقانی)",
  site_short_name: "آسام سرام",
  tagline: "تأمین تخصصی پرسلان و کاشی از ۲۰ کارخانه رسمی + نمایندگی انحصاری چسب کاشی کیجا (KIJA)",
  hero_title: "معماری لوکس با پرسلان و سرامیک اصیل",
  hero_subtitle: "همکاری رسمی با ۲۰ کارخانه معتبر کشور، ارسال مستقیم به سراسر ایران و نمایندگی انحصاری چسب کاشی کیجا (KIJA).",
  phone_1: "09137795454",
  phone_2: "09138537405",
  instagram_handle: "dehghani.ceram",
  instagram_url: "https://instagram.com/dehghani.ceram",
  whatsapp_url: "https://chat.whatsapp.com/asam-ceram-dehghani",
  cv_url: "https://cv.asam-ceram.ir",
  site_url: "https://asam-ceram.ir",
  yazd_label: "بازرگانی کاشی و سرامیک آسام سرام (شعبه یزد)",
  yazd_address: "یزد — شعبه مرکزی بازرگانی کاشی و سرامیک آسام سرام",
  yazd_maps_url: "https://maps.app.goo.gl/GuFXJba5yJFpvX1t9",
  qeshm_label: "شعبه قشم — آسام سرام",
  qeshm_address: "X767+7M7, Qeshm, Iran",
  qeshm_maps_url: "https://maps.google.com/?q=X767%2B7M7,+Qeshm,+Iran",
  hours_morning: "08:00–14:00",
  hours_evening: "16:30–22:30",
  partner_count: "20",
  content_version: "1.0.0",
  seo_description: "شرکت بازرگانی کاشی و سرامیک آسام سرام (دهقانی)؛ نمایندگی انحصاری چسب کاشی کیجا (KIJA)، همکاری با ۲۰ کارخانه رسمی، ارسال سراسری از شعب یزد و قشم.",
};

export async function loadSettings(db: D1Database): Promise<Record<string, string>> {
  const out = { ...DEFAULT_SETTINGS };
  try {
    const res = await db.prepare("SELECT setting_key, setting_value FROM site_settings").all<{
      setting_key: string;
      setting_value: string;
    }>();
    for (const row of res.results || []) {
      out[row.setting_key] = row.setting_value;
    }
  } catch {
    // Fallback to defaults before migration/seed
  }
  return out;
}
