import type { Env } from "./_lib/env";
import { loadSettings } from "./_lib/settings";
import { renderLayout } from "./_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl } from "./_lib/security";
import { jsonLdScript, orgSchema } from "./_lib/seo";
import { formatJalali } from "./_lib/jalali";

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const s = await loadSettings(env.DB);
  const siteUrl = safeUrl(s.site_url || "https://asam-ceram.ir", "https://asam-ceram.ir");
  const cvUrl = safeUrl(s.cv_url || "https://cv.asam-ceram.ir", "https://cv.asam-ceram.ir");

  const [featuredRes, catsRes, brandsRes, blogsRes] = await Promise.all([
    env.DB.prepare(
      `SELECT p.slug, p.code, p.title_fa, p.size_label, p.finish, p.color_fa, p.main_image_url, b.name_fa as brand_name, c.name_fa as category_name
       FROM products p
       LEFT JOIN brands b ON b.id = p.brand_id
       LEFT JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1
       ORDER BY p.is_featured DESC, p.id ASC
       LIMIT 8`
    ).all<any>(),
    env.DB.prepare(
      `SELECT c.slug, c.name_fa, c.description_fa,
              (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.is_active = 1) as cnt,
              (SELECT p.main_image_url FROM products p WHERE p.category_id = c.id AND p.is_active = 1 ORDER BY p.is_featured DESC, p.id ASC LIMIT 1) as cover
       FROM categories c ORDER BY c.sort_order ASC LIMIT 6`
    ).all<any>(),
    env.DB.prepare(
      `SELECT slug, name_fa, tagline_fa, is_exclusive FROM brands ORDER BY is_exclusive DESC, sort_order ASC LIMIT 8`
    ).all<any>(),
    env.DB.prepare(
      `SELECT slug, title_fa, excerpt_fa, cover_image_url, published_at FROM blog_posts WHERE is_published = 1 ORDER BY published_at DESC LIMIT 3`
    ).all<any>(),
  ]);

  const featured = featuredRes.results || [];
  const cats = catsRes.results || [];
  const brands = brandsRes.results || [];
  const blogs = blogsRes.results || [];

  const body = `
  <!-- 1. Luxury Full-Width Hero -->
  <section class="hero">
    <div class="container">
      <div class="hero-card">
        <div class="hero-content">
          <span class="badge">نمایندگی انحصاری چسب کاشی کیجا (KIJA) • همکاری با ${escHtml(s.partner_count || "20")} کارخانه رسمی</span>
          <h1>${escHtml(s.hero_title || "معماری لوکس با پرسلان و سرامیک اصیل")}</h1>
          <p>${escHtml(s.hero_subtitle || "")}</p>
          <div class="hero-actions">
            <a href="/products" class="btn btn-primary">مشاهده کاتالوگ و محصولات</a>
            <button type="button" class="btn btn-outline" data-open-quote>مشاوره و استعلام قیمت</button>
          </div>
          <div class="hero-meta">
            <span>ارسال مستقیم به سراسر ایران</span>
            <span>•</span>
            <span>شعب فعال یزد و قشم</span>
            <span>•</span>
            <a href="${escAttr(cvUrl)}" target="_blank" rel="noopener noreferrer" style="color:var(--gold);font-weight:700;">کارت ویزیت دیجیتال ↗</a>
          </div>
        </div>
        <div class="hero-mosaic">
          <img src="/media/santorini-gold-lifestyle-01.jpg" alt="پرسلان سانتورینی گلد آسام سرام" fetchpriority="high" />
          <img src="/media/casablanca-teal-cafe-01.jpg" alt="پرسلان کاسابلانکا تیل" loading="eager" />
          <img src="/media/emerald-marble-bathroom.jpg" alt="پرسلان آمستردام سبز زمردی" loading="eager" />
        </div>
      </div>
    </div>
  </section>

  <!-- 2. Trust & Credibility Strip -->
  <section class="container">
    <div class="trust-strip">
      <div class="trust-item">
        <span class="trust-num">+${escHtml(s.partner_count || "20")}</span>
        <span class="trust-label">کارخانه رسمی همکار</span>
        <span class="trust-sub">ریوان حافظ، نوین سرام، دریا سرام، خاطره کویر یزد و...</span>
      </div>
      <div class="trust-item">
        <span class="trust-num">KIJA</span>
        <span class="trust-label">نمایندگی انحصاری چسب</span>
        <span class="trust-sub">چسب کاشی و پرسلان ویژه سایز بزرگ و اسلب</span>
      </div>
      <div class="trust-item">
        <span class="trust-num">۲ شعبه</span>
        <span class="trust-label">یزد و قشم</span>
        <span class="trust-sub">پاسخگویی سریع و امکان هماهنگی حضوری</span>
      </div>
      <div class="trust-item">
        <span class="trust-num">سراسری</span>
        <span class="trust-label">ارسال مستقیم پروژه‌ای</span>
        <span class="trust-sub">بسته‌بندی ایمن و تحویل به تمام شهرهای ایران</span>
      </div>
    </div>
  </section>

  <!-- 3. Visual Categories / Collections -->
  <section class="section">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="badge">دسته‌بندی کلکسیون‌ها</span>
          <h2>انتخاب سریع بر اساس سبک فضا</h2>
        </div>
        <a href="/products" class="btn btn-outline btn-sm">همه دسته‌ها ←</a>
      </div>
      <div class="grid-3">
        ${cats
          .map(
            (c) => `
          <a class="cat-card" href="/products?category=${escAttr(c.slug)}">
            <img src="${escAttr(safeUrl(c.cover || "/media/mendoza-gray-lifestyle.jpg"))}" alt="${escAttr(c.name_fa)}" loading="lazy" />
            <div class="cat-card-body">
              <h3>${escHtml(c.name_fa)}</h3>
              <span>${escHtml(c.cnt)} محصول آماده استعلام</span>
            </div>
          </a>`
          )
          .join("")}
      </div>
    </div>
  </section>

  <!-- 4. Best-Selling / Featured Products Grid -->
  <section class="section">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="badge">محصولات منتخب</span>
          <h2>پرفروش‌ترین پرسلان‌ها و کاشی‌های آسام سرام</h2>
          <p>روی «استعلام سریع» بزنید تا لیست سفارش شما بدون خروج از صفحه آماده شود.</p>
        </div>
        <a href="/products" class="btn btn-primary btn-sm">کاتالوگ کامل (${featured.length}+ طرح)</a>
      </div>
      <div class="grid-4">
        ${featured
          .map(
            (p) => `
          <article class="card">
            <a class="prod-img-wrap" href="/product/${escAttr(p.slug)}">
              <img src="${escAttr(safeUrl(p.main_image_url))}" alt="${escAttr(p.title_fa)}" loading="lazy" />
              <div class="prod-badge-pos">
                ${p.code ? `<span class="badge badge-dark">${escHtml(p.code)}</span>` : ""}
              </div>
            </a>
            <div class="prod-body">
              <h3 class="prod-title"><a href="/product/${escAttr(p.slug)}">${escHtml(p.title_fa)}</a></h3>
              <div class="prod-meta">
                ${p.size_label ? `<span class="spec-pill">${escHtml(p.size_label)}</span>` : ""}
                ${p.finish ? `<span class="spec-pill">${escHtml(p.finish)}</span>` : ""}
                ${p.brand_name ? `<span class="spec-pill">${escHtml(p.brand_name)}</span>` : ""}
              </div>
              <div class="prod-actions">
                <a class="btn btn-outline btn-sm" href="/product/${escAttr(p.slug)}">مشخصات</a>
                <button type="button" class="btn btn-primary btn-sm" data-add-quote data-slug="${escAttr(p.slug)}" data-title="${escAttr(p.title_fa)}">استعلام سریع</button>
              </div>
            </div>
          </article>`
          )
          .join("")}
      </div>
    </div>
  </section>

  <!-- 5. Why Asam Ceram + Buying Steps -->
  <section class="section">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="badge">چرا آسام سرام؟</span>
          <h2>مسیر ساده و مطمئن خرید عمده و پروژه‌ای</h2>
        </div>
        <a href="/brands" class="btn btn-outline btn-sm">مشاهده برندهای همکار</a>
      </div>
      <div class="steps-grid">
        <div class="step-card">
          <span class="step-num">۱</span>
          <h3 style="margin:0 0 6px;">انتخاب طرح و ابعاد</h3>
          <p style="margin:0;font-size:0.88rem;color:var(--text-muted);">مقایسه ۶۸+ تصویر واقعی و کاتالوگ فنی از ۲۰ کارخانه معتبر داخلی.</p>
        </div>
        <div class="step-card">
          <span class="step-num">۲</span>
          <h3 style="margin:0 0 6px;">محاسبه دقیق متراژ</h3>
          <p style="margin:0;font-size:0.88rem;color:var(--text-muted);">تخمین تعداد کارتن و میزان چسب کاشی کیجا با ضریب پرت استاندارد.</p>
        </div>
        <div class="step-card">
          <span class="step-num">۳</span>
          <h3 style="margin:0 0 6px;">استعلام و مشاوره</h3>
          <p style="margin:0;font-size:0.88rem;color:var(--text-muted);">دریافت قیمت روز کارخانه و موجودی انبار از کارشناسان شعب یزد و قشم.</p>
        </div>
        <div class="step-card">
          <span class="step-num">۴</span>
          <h3 style="margin:0 0 6px;">ارسال سراسری</h3>
          <p style="margin:0;font-size:0.88rem;color:var(--text-muted);">بارگیری مطمئن و تحویل سریع به تمام پروژه‌های مسکونی و تجاری کشور.</p>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:20px;justify-content:center;">
        ${brands
          .map(
            (b) =>
              `<a href="/brand/${escAttr(b.slug)}" class="btn btn-outline btn-sm">${b.is_exclusive ? "★ " : ""}${escHtml(b.name_fa)}</a>`
          )
          .join("")}
      </div>
    </div>
  </section>

  <!-- 6. Interactive Quick Area / Box Calculator -->
  <section class="section">
    <div class="container">
      <div class="calc-band">
        <div>
          <span class="badge">ابزار کاربردی پروژه</span>
          <h2 style="margin:10px 0;">محاسبه‌گر سریع متراژ، کارتن و چسب کیجا</h2>
          <p style="color:var(--text-muted);margin:0 0 12px;">مساحت فضا را وارد کنید تا تعداد کارتن مورد نیاز و تخمین چسب کاشی کیجا (KIJA) فوراً محاسبه شود.</p>
          <a href="/blog/tile-calculator-and-waste-factor" class="ctx-link">مطالعه راهنمای محاسبه پرت کاشی ←</a>
        </div>
        <form data-tile-calc onsubmit="return false;">
          <div class="form-grid">
            <div class="field">
              <label>مساحت خالص فضا (متر مربع)</label>
              <input type="number" step="0.5" min="1" value="60" data-calc-area />
            </div>
            <div class="field">
              <label>درصد پرت پیشنهادی</label>
              <select data-calc-waste>
                <option value="5">۵٪ (فضای ساده)</option>
                <option value="10" selected>۱۰٪ (استاندارد)</option>
                <option value="15">۱۵٪ (چیدمان لوزی / پرستون)</option>
              </select>
            </div>
            <div class="field full">
              <label>پوشش هر کارتن (متر مربع)</label>
              <select data-calc-cov>
                <option value="1.44" selected>۱.۴۴ م² (ابعاد ۱۲۰×۱۲۰ و ۶۰×۱۲۰)</option>
                <option value="2.00">۲.۰۰ م² (ابعاد ۱۰۰×۱۰۰)</option>
                <option value="1.08">۱.۰۸ م² (سایز متوسط)</option>
              </select>
            </div>
          </div>
          <div class="calc-result">
            <div><strong data-out-total>66.0 م²</strong><span>متراژ با پرت</span></div>
            <div><strong data-out-boxes>46 کارتن</strong><span>تعداد کارتن</span></div>
            <div><strong data-out-glue>17 کیسه ۲۰ک</strong><span>تخمین چسب KIJA</span></div>
          </div>
        </form>
      </div>
    </div>
  </section>

  <!-- 6b. Editorial Buying Guides Strip -->
  <section class="section">
    <div class="container">
      <div class="section-head">
        <div>
          <span class="badge">مجله و راهنمای خرید</span>
          <h2>نکات فنی انتخاب و نصب حرفه‌ای</h2>
        </div>
        <a href="/blog" class="btn btn-outline btn-sm">همه مقالات ←</a>
      </div>
      <div class="grid-3">
        ${blogs
          .map(
            (b) => `
          <article class="card">
            <a class="prod-img-wrap" href="/blog/${escAttr(b.slug)}">
              <img src="${escAttr(safeUrl(b.cover_image_url))}" alt="${escAttr(b.title_fa)}" loading="lazy" />
            </a>
            <div class="prod-body">
              <span style="font-size:0.76rem;color:var(--gold);font-weight:700;">${escHtml(formatJalali(b.published_at))}</span>
              <h3 class="prod-title"><a href="/blog/${escAttr(b.slug)}">${escHtml(b.title_fa)}</a></h3>
              <p style="margin:0;font-size:0.86rem;color:var(--text-muted);">${escHtml(b.excerpt_fa)}</p>
              <div class="prod-actions">
                <a class="btn btn-outline btn-sm" href="/blog/${escAttr(b.slug)}">مطالعه مقاله</a>
              </div>
            </div>
          </article>`
          )
          .join("")}
      </div>
    </div>
  </section>

  <!-- 7. Branches & Contact CTA connecting directly to cv.asam-ceram.ir -->
  <section class="section">
    <div class="container">
      <div class="cta-band">
        <div>
          <span class="badge" style="color:#d5b46c;">شعب یزد و قشم • مشاوره مستقیم</span>
          <h2 style="margin:12px 0 8px;">آماده ثبت سفارش یا استعلام قیمت روز هستید؟</h2>
          <p style="margin:0 0 18px;">برای دسترسی سریع به شماره‌ها، ذخیره مخاطب (vCard)، ساعت کاری زنده تهران، گروه واتساپ و مسیریابی شعب یزد و قشم وارد کارت ویزیت دیجیتال شوید.</p>
          <div style="display:flex;flex-wrap:wrap;gap:10px;">
            <a href="${escAttr(cvUrl)}" target="_blank" rel="noopener noreferrer" class="btn btn-primary">ورود به کارت ویزیت دیجیتال (cv.asam-ceram.ir)</a>
            <a href="/contact" class="btn btn-outline" style="background:transparent;color:#f6f5f1;border-color:rgba(246,245,241,0.3);">فرم تماس و شعب</a>
          </div>
        </div>
        <div style="background:rgba(255,255,255,0.06);border:1px solid rgba(213,180,108,0.28);border-radius:20px;padding:18px;display:flex;flex-direction:column;gap:12px;">
          <a href="${escAttr(safeUrl(s.yazd_maps_url))}" target="_blank" rel="noopener noreferrer" style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:10px;">
            <div><strong>بازرگانی کاشی و سرامیک آسام سرام</strong><br><small style="color:#cfc9bc;">شعبه یزد — گوگل مپ</small></div>
            <span style="color:#d5b46c;font-weight:700;">مسیریابی ↗</span>
          </a>
          <a href="${escAttr(safeUrl(s.qeshm_maps_url))}" target="_blank" rel="noopener noreferrer" style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(255,255,255,0.12);padding-bottom:10px;">
            <div><strong>شعبه قشم — آسام سرام</strong><br><small style="color:#cfc9bc;direction:ltr;display:inline-block;">${escHtml(s.qeshm_address)}</small></div>
            <span style="color:#d5b46c;font-weight:700;">نقشه ↗</span>
          </a>
          <div style="display:flex;justify-content:space-between;font-size:0.9rem;">
            <a href="tel:${escAttr(s.phone_1)}" style="direction:ltr;color:#d5b46c;font-weight:800;">${escHtml(s.phone_1)}</a>
            <a href="tel:${escAttr(s.phone_2)}" style="direction:ltr;color:#d5b46c;font-weight:800;">${escHtml(s.phone_2)}</a>
          </div>
        </div>
      </div>
    </div>
  </section>
  `;

  return htmlResponse(
    renderLayout({
      title: `${s.site_name} | کاتالوگ پرسلان، کاشی و چسب کیجا`,
      description: s.seo_description,
      canonical: siteUrl,
      activeNav: "home",
      settings: s,
      jsonLd: jsonLdScript(orgSchema(siteUrl, s)),
      body,
    }),
    200,
    { "Cache-Control": "public, max-age=120, s-maxage=600" }
  );
};
