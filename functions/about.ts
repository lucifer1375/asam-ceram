import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";
import { renderLayout } from "./_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl } from "./_lib/security";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const body = `
  <section class="container" style="padding:26px 0 44px;">
    <div class="breadcrumbs"><a href="/">صفحه اصلی</a> <span>/</span> <span>درباره آسام سرام</span></div>
    <div class="hero-card" style="margin-bottom:24px;">
      <div>
        <span class="badge">درباره ما</span>
        <h1 style="font-size:2rem;">${escHtml(s.site_name)}</h1>
        <p style="color:var(--text-muted);">شرکت بازرگانی کاشی و سرامیک آسام سرام (دهقانی) با تمرکز بر تأمین تخصصی انواع پرسلان‌های سایز بزرگ، کاشی و سرامیک ساختمانی و نمایندگی انحصاری چسب کاشی کیجا (KIJA)، آماده همکاری با سازندگان، معماران، انبوه‌سازان و خریداران عمده در سراسر کشور است.</p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px;">
          <a href="/products" class="btn btn-primary">مشاهده کاتالوگ</a>
          <a href="${escAttr(safeUrl(s.cv_url))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline">کارت ویزیت دیجیتال</a>
        </div>
      </div>
      <div class="hero-mosaic">
        <img src="/media/bern-porcelain-editorial.jpg" alt="کاتالوگ آسام سرام" />
        <img src="/media/terrace-wood-deck-interior.jpg" alt="طراحی فضای باز آسام سرام" />
        <img src="/media/warm-wood-bathroom.jpg" alt="طراحی سرویس آسام سرام" />
      </div>
    </div>

    <div class="grid-3">
      <div class="card card-pad">
        <h3 style="margin:0 0 8px;color:var(--gold);">همکاری با ۲۰ کارخانه رسمی</h3>
        <p style="margin:0;color:var(--text-muted);font-size:0.92rem;">تأمین مستقیم از برندهای معتبر از جمله ریوان حافظ، نوین سرام، دریا سرام، خاطره کویر یزد، ساناز و ارم با تضمین اصالت و درجه‌بندی واقعی.</p>
      </div>
      <div class="card card-pad">
        <h3 style="margin:0 0 8px;color:var(--gold);">نمایندگی انحصاری چسب KIJA</h3>
        <p style="margin:0;color:var(--text-muted);font-size:0.92rem;">ارائه سبد کامل چسب کاشی و پرسلان کیجا متناسب با شرایط آب‌وهوایی مختلف ایران از کویر یزد تا رطوبت ساحلی قشم.</p>
      </div>
      <div class="card card-pad">
        <h3 style="margin:0 0 8px;color:var(--gold);">ارسال سراسری و پشتیبانی</h3>
        <p style="margin:0;color:var(--text-muted);font-size:0.92rem;">هماهنگی بارگیری و ارسال مستقیم پروژه‌ای به تمام استان‌ها با پشتیبانی سریع از دو شعبه فعال در یزد و قشم.</p>
      </div>
    </div>
  </section>`;

  return htmlResponse(
    renderLayout({
      title: `درباره ما | ${s.site_short_name}`,
      activeNav: "about",
      settings: s,
      body,
    })
  );
};
