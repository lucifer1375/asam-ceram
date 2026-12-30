import { escAttr, escHtml, safeUrl } from "./security";
import { formatJalali } from "./jalali";

export interface LayoutOptions {
  title: string;
  description?: string;
  canonical?: string;
  activeNav?: "home" | "products" | "brands" | "about" | "blog" | "contact" | "admin";
  settings: Record<string, string>;
  jsonLd?: string;
  body: string;
}

export function renderLayout(opts: LayoutOptions): string {
  const s = opts.settings;
  const siteUrl = safeUrl(s.site_url || "https://asam-ceram.ir", "https://asam-ceram.ir");
  const cvUrl = safeUrl(s.cv_url || "https://cv.asam-ceram.ir", "https://cv.asam-ceram.ir");
  const desc = opts.description || s.seo_description || "";
  const canonical = opts.canonical || siteUrl;
  const nav = opts.activeNav || "";
  const todayFa = formatJalali(new Date());

  return `<!doctype html>
<html lang="fa" dir="rtl" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escHtml(opts.title)}</title>
  <meta name="description" content="${escAttr(desc)}" />
  <link rel="canonical" href="${escAttr(canonical)}" />
  <link rel="icon" href="/assets/logo.webp" type="image/webp" />
  <meta property="og:title" content="${escAttr(opts.title)}" />
  <meta property="og:description" content="${escAttr(desc)}" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${escAttr(siteUrl)}/assets/logo.webp" />
  <link rel="stylesheet" href="/assets/styles.css" />
  ${opts.jsonLd || ""}
</head>
<body>
  <header class="site-header">
    <div class="container header-inner">
      <a class="brand-link" href="/">
        <img class="brand-logo" src="/assets/logo.webp" alt="${escAttr(s.site_short_name || "آسام سرام")}" />
        <span>
          ${escHtml(s.site_short_name || "آسام سرام")} <small style="color:var(--gold);">(دهقانی)</small>
          <span class="brand-sub">کاشی، پرسلان و چسب انحصاری KIJA</span>
        </span>
      </a>

      <nav class="nav-links" aria-label="منوی اصلی">
        <a href="/" class="${nav === "home" ? "active" : ""}">صفحه اصلی</a>
        <div class="nav-drop">
          <a href="/products" class="${nav === "products" ? "active" : ""}">محصولات ▾</a>
          <div class="nav-submenu" data-nav-cats>
            <a href="/products">همه محصولات</a>
            <a href="/products?category=porcelain">پرسلان تمام‌بدنه</a>
            <a href="/products?category=marble-look">طرح سنگ مرمر</a>
          </div>
        </div>
        <div class="nav-drop">
          <a href="/brands" class="${nav === "brands" ? "active" : ""}">برندها و KIJA ▾</a>
          <div class="nav-submenu" data-nav-brands>
            <a href="/brands">همه برندها و کارخانه‌ها</a>
            <a href="/brand/kija">چسب کاشی کیجا (KIJA)</a>
            <a href="/brand/rivan-hafez">ریوان حافظ</a>
            <a href="/brand/novin-ceram">نوین سرام</a>
            <a href="/brand/darya-ceram">دریا سرام</a>
            <a href="/brand/khatereh-kavir">خاطره کویر یزد</a>
            <a href="/brand/sanaz">ساناز</a>
            <a href="/brand/eram">ارم</a>
          </div>
        </div>
        <a href="/blog" class="${nav === "blog" ? "active" : ""}">راهنمای خرید</a>
        <a href="${escAttr(cvUrl)}" target="_blank" rel="noopener noreferrer">کارت ویزیت دیجیتال</a>
      </nav>

      <div class="header-actions">
        <button type="button" class="btn btn-outline btn-sm" data-open-quote>
          استعلام سریع
          <span class="badge" style="padding:1px 7px;" data-quote-count>0</span>
        </button>
        <button type="button" class="icon-btn" data-theme-toggle aria-label="تغییر تم">☾</button>
        <button type="button" class="icon-btn mobile-toggle" data-nav-toggle aria-label="منو">☰</button>
      </div>
    </div>
  </header>

  <main>${opts.body}</main>

  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <a class="brand-link" href="/" style="margin-bottom:10px;">
            <img class="brand-logo" src="/assets/logo.webp" alt="${escAttr(s.site_short_name || "آسام سرام")}" />
            <span>${escHtml(s.site_name || "شرکت بازرگانی کاشی و سرامیک آسام سرام (دهقانی)")}</span>
          </a>
          <p style="font-size:0.88rem;color:var(--text-muted);margin:8px 0 12px;">${escHtml(s.tagline || "")}</p>
          <a class="btn btn-primary btn-sm" href="${escAttr(cvUrl)}" target="_blank" rel="noopener noreferrer">مشاهده کارت ویزیت دیجیتال (cv)</a>
        </div>
        <div>
          <h4>دسترسی سریع</h4>
          <ul class="footer-links">
            <li><a href="/products">همه محصولات و کاتالوگ</a></li>
            <li><a href="/products?category=porcelain">پرسلان تمام‌بدنه</a></li>
            <li><a href="/products?category=marble-look">طرح سنگ مرمر</a></li>
            <li><a href="/brands">برندهای همکار و KIJA</a></li>
            <li><a href="/blog">راهنمای خرید و نصب</a></li>
          </ul>
        </div>
        <div>
          <h4>ارتباط و استعلام</h4>
          <ul class="footer-links">
            <li><a href="tel:${escAttr(s.phone_1 || "09137795454")}" style="direction:ltr;display:inline-block;">${escHtml(s.phone_1 || "09137795454")}</a></li>
            <li><a href="tel:${escAttr(s.phone_2 || "09138537405")}" style="direction:ltr;display:inline-block;">${escHtml(s.phone_2 || "09138537405")}</a></li>
            <li><a href="${escAttr(safeUrl(s.instagram_url, "#"))}" target="_blank" rel="noopener noreferrer">اینستاگرام: ${escHtml(s.instagram_handle || "dehghani.ceram")}</a></li>
            <li><a href="${escAttr(safeUrl(s.whatsapp_url, "#"))}" target="_blank" rel="noopener noreferrer">گروه واتساپ</a></li>
            <li><a href="/cv">پیش‌نمایش کارت ویزیت (/cv)</a></li>
          </ul>
        </div>
        <div>
          <h4>شعب یزد و قشم</h4>
          <ul class="footer-links">
            <li><a href="${escAttr(safeUrl(s.yazd_maps_url, "#"))}" target="_blank" rel="noopener noreferrer">بازرگانی کاشی و سرامیک آسام سرام (شعبه یزد)</a></li>
            <li><a href="${escAttr(safeUrl(s.qeshm_maps_url, "#"))}" target="_blank" rel="noopener noreferrer">شعبه قشم — ${escHtml(s.qeshm_address || "X767+7M7, Qeshm, Iran")}</a></li>
            <li>ساعات کاری: ${escHtml(s.hours_morning || "08:00–14:00")} | ${escHtml(s.hours_evening || "16:30–22:30")}</li>
            <li><a href="/sitemap.xml">نقشه سایت (Sitemap)</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        <span>© ${escHtml(s.site_short_name || "آسام سرام")} — نسخه محتوا ${escHtml(s.content_version || "1.0.0")}</span>
        <span>تاریخ امروز به وقت تهران: ${escHtml(todayFa)}</span>
      </div>
    </div>
  </footer>

  <!-- Instant Quote Drawer -->
  <div id="quote-backdrop" class="drawer-backdrop"></div>
  <aside id="quote-drawer" class="quote-drawer" aria-label="سبد استعلام سریع">
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
      <h3 style="margin:0;">لیست استعلام قیمت سریع</h3>
      <button type="button" class="icon-btn" data-close-quote aria-label="بستن">×</button>
    </div>
    <div id="quote-items-list"></div>
    <form id="drawer-inquiry-form" data-inquiry-form style="margin-top:16px;display:flex;flex-direction:column;gap:12px;">
      <input type="hidden" id="quote-products-input" name="product_slug" value="" />
      <div data-form-status style="display:none;"></div>
      <div class="field">
        <label>نام و نام خانوادگی *</label>
        <input type="text" name="full_name" required placeholder="مثال: علی رضایی" />
      </div>
      <div class="field">
        <label>شماره تماس *</label>
        <input type="tel" name="phone" required placeholder="0913xxxxxxx" />
      </div>
      <div class="field">
        <label>شهر مقصد</label>
        <input type="text" name="city" placeholder="یزد، تهران، قشم..." />
      </div>
      <div class="field">
        <label>متراژ تقریبی (متر مربع)</label>
        <input type="number" step="0.1" min="0" name="area_sqm" placeholder="مثال: 120" />
      </div>
      <div class="field">
        <label>توضیحات</label>
        <textarea name="message" rows="3" placeholder="سؤال درباره موجودی، قیمت عمده یا چسب کیجا..."></textarea>
      </div>
      <button type="submit" class="btn btn-primary">ثبت درخواست استعلام</button>
    </form>
  </aside>

  <script src="/assets/app.js" defer></script>
</body>
</html>`;
}
