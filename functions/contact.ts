import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";
import { renderLayout } from "./_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl } from "./_lib/security";
import { tehranOpenStatus } from "./_lib/jalali";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const st = tehranOpenStatus();
  const cvUrl = safeUrl(s.cv_url || "https://cv.asam-ceram.ir", "https://cv.asam-ceram.ir");

  const body = `
  <section class="container" style="padding:26px 0 44px;">
    <div class="breadcrumbs"><a href="/">صفحه اصلی</a> <span>/</span> <span>تماس و شعب</span></div>
    <div class="section-head">
      <div>
        <span class="badge ${st.isOpen ? "badge-ok" : "badge-danger"}">${st.isOpen ? "اکنون باز هستیم" : "خارج از ساعت کاری"} • تهران ${escHtml(st.timeText)}</span>
        <h1>تماس با شرکت بازرگانی آسام سرام (دهقانی)</h1>
      </div>
      <a href="${escAttr(cvUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">باز کردن کارت ویزیت دیجیتال (cv)</a>
    </div>

    <div class="grid-2" style="align-items:start;">
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="card card-pad" id="yazd">
          <span class="badge">شعبه مرکزی</span>
          <h2 style="margin:8px 0 6px;">بازرگانی کاشی و سرامیک آسام سرام</h2>
          <p style="margin:0 0 12px;color:var(--text-muted);font-size:0.92rem;">${escHtml(s.yazd_address)}</p>
          <a href="${escAttr(safeUrl(s.yazd_maps_url))}" target="_blank" rel="noopener noreferrer" class="btn btn-primary btn-sm">مسیریابی در گوگل مپ (یزد)</a>
        </div>

        <div class="card card-pad" id="qeshm">
          <span class="badge">شعبه جنوب</span>
          <h2 style="margin:8px 0 6px;">${escHtml(s.qeshm_label)}</h2>
          <p style="margin:0 0 12px;color:var(--text-muted);direction:ltr;text-align:right;font-weight:700;">${escHtml(s.qeshm_address)}</p>
          <a href="${escAttr(safeUrl(s.qeshm_maps_url))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">مشاهده روی نقشه (قشم)</a>
        </div>

        <div class="card card-pad">
          <h3 style="margin:0 0 10px;">شماره‌های تماس و شبکه‌های اجتماعی</h3>
          <div style="display:flex;flex-direction:column;gap:8px;font-size:0.94rem;">
            <div style="display:flex;justify-content:space-between;">
              <a href="tel:${escAttr(s.phone_1)}" style="direction:ltr;font-weight:800;">${escHtml(s.phone_1)}</a>
              <button type="button" class="btn btn-ghost btn-sm" data-copy="${escAttr(s.phone_1)}">کپی</button>
            </div>
            <div style="display:flex;justify-content:space-between;">
              <a href="tel:${escAttr(s.phone_2)}" style="direction:ltr;font-weight:800;">${escHtml(s.phone_2)}</a>
              <button type="button" class="btn btn-ghost btn-sm" data-copy="${escAttr(s.phone_2)}">کپی</button>
            </div>
            <div>ساعات کاری: ${escHtml(s.hours_morning)} و ${escHtml(s.hours_evening)}</div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
              <a href="${escAttr(safeUrl(s.instagram_url))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">اینستاگرام: ${escHtml(s.instagram_handle)}</a>
              <a href="${escAttr(safeUrl(s.whatsapp_url))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">گروه واتساپ</a>
              <a href="/cv.vcf" download="asam-ceram-dehghani.vcf" class="btn btn-outline btn-sm">دانلود vCard</a>
            </div>
          </div>
        </div>
      </div>

      <div class="card card-pad">
        <h2 style="margin:0 0 8px;">فرم مشاوره و استعلام قیمت</h2>
        <p style="margin:0 0 16px;color:var(--text-muted);font-size:0.9rem;">درخواست خود را ثبت کنید تا قیمت روز کارخانه و موجودی انبار اعلام شود.</p>
        <form data-inquiry-form>
          <div data-form-status style="display:none;"></div>
          <div class="form-grid">
            <div class="field"><label>نام و نام خانوادگی *</label><input type="text" name="full_name" required /></div>
            <div class="field"><label>شماره تماس *</label><input type="tel" name="phone" required /></div>
            <div class="field"><label>شهر</label><input type="text" name="city" /></div>
            <div class="field"><label>متراژ تقریبی (م²)</label><input type="number" step="0.1" name="area_sqm" /></div>
            <div class="field full"><label>محصول یا کد مدنظر</label><input type="text" name="product_slug" placeholder="مثال: سانتورینی گلد یا چسب کیجا" /></div>
            <div class="field full"><label>پیام</label><textarea name="message" rows="4"></textarea></div>
          </div>
          <button type="submit" class="btn btn-primary" style="margin-top:14px;width:100%;">ثبت درخواست</button>
        </form>
      </div>
    </div>
  </section>`;

  return htmlResponse(
    renderLayout({
      title: `تماس با ما و شعب | ${s.site_short_name}`,
      activeNav: "contact",
      settings: s,
      body,
    })
  );
};
