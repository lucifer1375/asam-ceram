import type { Env } from "../_lib/env";
import { loadSettings } from "../_lib/settings";
import { renderLayout } from "../_lib/layout";
import { escAttr, escHtml, htmlResponse, safeUrl, sanitizeRichHtml } from "../_lib/security";
import { injectInternalLinks, loadInternalLinks } from "../_lib/linker";
import { formatJalali } from "../_lib/jalali";
import { breadcrumbSchema, jsonLdScript } from "../_lib/seo";

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const slug = String(params.slug || "").trim();
  const s = await loadSettings(env.DB);
  const siteUrl = safeUrl(s.site_url || "https://asam-ceram.ir", "https://asam-ceram.ir");

  const post = await env.DB.prepare("SELECT * FROM blog_posts WHERE slug = ?1 AND is_published = 1")
    .bind(slug)
    .first<any>();

  if (!post) {
    return htmlResponse(
      renderLayout({
        title: "مقاله یافت نشد | آسام سرام",
        settings: s,
        body: `<section class="container" style="padding:60px 0;text-align:center;"><h1>مقاله مورد نظر یافت نشد</h1><a href="/blog" class="btn btn-primary">بازگشت به مجله</a></section>`,
      }),
      404
    );
  }

  const linkRules = await loadInternalLinks(env.DB);
  const linkedContent = injectInternalLinks(sanitizeRichHtml(post.content_html), linkRules, `/blog/${post.slug}`);

  const jsonLd =
    jsonLdScript({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title_fa,
      datePublished: post.published_at,
      dateModified: post.updated_at || post.published_at,
      image: post.cover_image_url ? `${siteUrl}${post.cover_image_url}` : undefined,
      author: { "@type": "Organization", name: post.author_fa || "تحریریه آسام سرام" },
    }) +
    jsonLdScript(
      breadcrumbSchema(siteUrl, [
        { name: "صفحه اصلی", url: "/" },
        { name: "راهنمای خرید", url: "/blog" },
        { name: post.title_fa, url: `/blog/${post.slug}` },
      ])
    );

  const body = `
  <article class="container" style="padding:26px 0 44px;max-width:860px;">
    <div class="breadcrumbs"><a href="/">صفحه اصلی</a> <span>/</span> <a href="/blog">راهنمای خرید</a> <span>/</span> <span>${escHtml(post.title_fa)}</span></div>
    <div class="card card-pad">
      <span class="badge">${escHtml(formatJalali(post.published_at))} • ${escHtml(post.author_fa)}</span>
      <h1 style="margin:12px 0;">${escHtml(post.title_fa)}</h1>
      ${post.cover_image_url ? `<img src="${escAttr(safeUrl(post.cover_image_url))}" alt="${escAttr(post.title_fa)}" style="border-radius:18px;margin:14px 0 20px;width:100%;max-height:420px;object-fit:cover;" />` : ""}
      <div style="font-size:1rem;line-height:1.95;">${linkedContent}</div>
      <div style="margin-top:24px;padding-top:16px;border-top:1px solid var(--border);display:flex;gap:10px;flex-wrap:wrap;">
        <a href="/products" class="btn btn-primary btn-sm">مشاهده محصولات مرتبط</a>
        <a href="${escAttr(safeUrl(s.cv_url))}" target="_blank" rel="noopener noreferrer" class="btn btn-outline btn-sm">مشاوره از کارت ویزیت دیجیتال</a>
      </div>
    </div>
  </article>`;

  return htmlResponse(
    renderLayout({
      title: `${post.title_fa} | ${s.site_short_name}`,
      description: post.excerpt_fa,
      canonical: `${siteUrl}/blog/${post.slug}`,
      activeNav: "blog",
      settings: s,
      jsonLd,
      body,
    })
  );
};
