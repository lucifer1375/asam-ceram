export function jsonLdScript(obj: unknown): string {
  const safe = JSON.stringify(obj).replace(/</g, "\\u003c");
  return `<script type="application/ld+json">${safe}</script>`;
}

export function orgSchema(siteUrl: string, settings: Record<string, string>) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: settings.site_name || "شرکت بازرگانی کاشی و سرامیک آسام سرام (دهقانی)",
    url: siteUrl,
    logo: `${siteUrl}/assets/logo.webp`,
    sameAs: [settings.instagram_url || "https://instagram.com/dehghani.ceram", settings.cv_url || "https://cv.asam-ceram.ir"],
    contactPoint: [
      { "@type": "ContactPoint", telephone: "+98-913-779-5454", contactType: "sales", areaServed: "IR", availableLanguage: "fa" },
      { "@type": "ContactPoint", telephone: "+98-913-853-7405", contactType: "sales", areaServed: "IR", availableLanguage: "fa" },
    ],
  };
}

export function breadcrumbSchema(siteUrl: string, items: Array<{ name: string; url: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      name: item.name,
      item: item.url.startsWith("http") ? item.url : `${siteUrl}${item.url}`,
    })),
  };
}
