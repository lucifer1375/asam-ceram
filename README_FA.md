# شرکت بازرگانی کاشی و سرامیک آسام سرام (دهقانی)
## مخزن آماده GitHub → Cloudflare Pages + D1 (کاملاً بدون R2!)

این مخزن شامل **وب‌سایت فروشگاهی استاتیک‌محور لندینگ‌پیج مانند (`asam-ceram.ir`)** و **کارت ویزیت دیجیتال (`cv.asam-ceram.ir`)** به همراه **پنل مدیریت امن (`/admin`)** و **به‌روزرسان زنده (`/admin/updater`)** است.

### ویژگی کلیدی معماری: صفر R2!
- تمام **۶۸ تصویر یکتای استخراج‌شده از `asams.zip`** داخل `public/media/` قرار دارند و مستقیماً از CDN جهانی Cloudflare Pages (رایگان و فوق‌سریع) سرو می‌شوند.
- برای آپلود تصاویر جدید از پنل `/admin/media`، داده‌ها داخل جدول `media_blobs` پایگاه داده **Cloudflare D1** ذخیره و از مسیر `/media/d1/:id` با کش `immutable` سرو می‌شوند.
- هیچ باکت یا کد R2 در این پروژه وجود ندارد.

---

## مراحل استقرار روی GitHub و Cloudflare Pages

### گام ۱: ساخت مخزن GitHub و آپلود فایل‌ها
```bash
git init
git add .
git commit -m "Initial release: Asam Ceram Cloudflare Pages + D1 (Zero R2)"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/asam-ceram.git
git push -u origin main
```

### گام ۲: اتصال به Cloudflare Pages
1. وارد داشبورد **Cloudflare** شوید و به **Workers & Pages → Create → Pages → Connect to Git** بروید.
2. مخزن `asam-ceram` را انتخاب کنید.
3. تنظیمات بیلد را دقیقاً به‌صورت زیر قرار دهید:
   - **Build command:** `npm run build`
   - **Build output directory:** `public`

### گام ۳: ساخت دیتابیس Cloudflare D1 و اجرای Schema + Seed
```bash
# ساخت دیتابیس
npx wrangler d1 create asam-ceram-db

# مقدار database_id خروجی را در wrangler.toml جایگزین کنید، سپس:
npx wrangler d1 execute asam-ceram-db --remote --file=./migrations/0001_init.sql
npx wrangler d1 execute asam-ceram-db --remote --file=./seed.sql
```

### گام ۴: اتصال Binding `DB` و Secret کلید راه‌اندازی مدیر
در تنظیمات پروژه Pages (`Settings → Variables and Secrets` و `Settings → Functions → D1 database bindings`):
1. **D1 Database Binding:** نام متغیر را دقیقاً **`DB`** بگذارید و دیتابیس `asam-ceram-db` را انتخاب کنید.
2. **Encrypted Secret:** متغیری با نام **`ADMIN_SETUP_KEY`** و یک رمز قوی ایجاد کنید.
3. یک‌بار پروژه را **Redeploy** کنید.

### گام ۵: اتصال دامنه‌های اختصاصی (`asam-ceram.ir` و `cv.asam-ceram.ir`)
در بخش **Custom domains** همان پروژه Pages:
1. دامنه اصلی **`asam-ceram.ir`** (و در صورت نیاز `www.asam-ceram.ir`) را اضافه کنید.
2. ساب‌دامین **`cv.asam-ceram.ir`** را **به همین پروژه Pages** متصل کنید.
   - فایل `functions/_middleware.ts` به‌صورت خودکار درخواست‌های `cv.asam-ceram.ir` را به کارت ویزیت دیجیتال (`public/cv.html`) هدایت می‌کند.
   - همچنین در صورت تمایل به استقرار جداگانه، نسخه مستقل در مسیر **`cv/index.html`** قرار داده شده است.
   - پیش‌نمایش کارت ویزیت روی دامنه اصلی از آدرس **`/cv`** نیز در دسترس است.

### گام ۶: ساخت اولین مدیر و استفاده از `/admin/updater`
1. به آدرس `https://asam-ceram.ir/admin/setup` بروید.
2. مقدار `ADMIN_SETUP_KEY` را وارد کرده و نام کاربری و رمز مدیر را بسازید.
3. برای به‌روزرسانی بدون ری‌دیپلوی:
   - وارد **`/admin/updater`** شوید.
   - یکی از فایل‌های نمونه در `examples/` یا فایل JSON اختصاصی خود را آپلود کنید.
   - ابتدا **Dry-Run** را بزنید، سپس **اعمال تغییرات**. قبل از هر تغییر یک اسنپ‌شات خودکار داخل جدول `update_snapshots` دیتابیس D1 ذخیره می‌شود تا در صورت نیاز با یک کلیک **Rollback** کنید.

## جایگزینی لوگو اصلی WebP
اگر فایل `logo.webp` اصلی استخراج‌شده از کارت ویزیت را دارید، کافی است آن را جایگزین فایل `public/assets/logo.webp` کنید و به GitHub push نمایید.
