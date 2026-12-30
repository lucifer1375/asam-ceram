/* Asam Ceram (Dehghani) — Lightweight Static-First Storefront UX */
(function () {
  "use strict";

  const THEME_KEY = "asam_theme";
  const QUOTE_KEY = "asam_quote_items";

  function applyTheme(theme) {
    const t = theme === "dark" ? "dark" : "light";
    document.documentElement.setAttribute("data-theme", t);
    try { localStorage.setItem(THEME_KEY, t); } catch (_) {}
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", t === "dark" ? "حالت روشن" : "حالت تاریک");
      btn.textContent = t === "dark" ? "☀" : "☾";
    });
  }

  function initTheme() {
    let saved = "light";
    try { saved = localStorage.getItem(THEME_KEY) || "light"; } catch (_) {}
    applyTheme(saved);
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
        applyTheme(next);
      });
    });
  }

  function toast(msg) {
    let el = document.getElementById("asam-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "asam-toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(window.__asamToastTimer);
    window.__asamToastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  // Copy buttons (phone numbers, addresses)
  function initCopy() {
    document.addEventListener("click", async (e) => {
      const btn = e.target.closest("[data-copy]");
      if (!btn) return;
      const val = btn.getAttribute("data-copy") || "";
      try {
        await navigator.clipboard.writeText(val);
        toast("کپی شد: " + val);
      } catch (_) {
        const ta = document.createElement("textarea");
        ta.value = val;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
        toast("کپی شد: " + val);
      }
    });
  }

  // Mobile nav toggle
  function initNav() {
    const toggle = document.querySelector("[data-nav-toggle]");
    const nav = document.querySelector(".nav-links");
    if (toggle && nav) {
      toggle.addEventListener("click", () => nav.classList.toggle("open"));
    }
  }

  // Product image gallery switcher
  function initGallery() {
    const main = document.getElementById("gallery-main-img");
    const thumbs = document.querySelectorAll("[data-gallery-src]");
    if (!main || !thumbs.length) return;
    thumbs.forEach((t) => {
      t.addEventListener("click", () => {
        main.src = t.getAttribute("data-gallery-src");
        thumbs.forEach((x) => x.classList.remove("active"));
        t.classList.add("active");
      });
    });
  }

  // Area / Box Calculator
  function initCalculators() {
    document.querySelectorAll("[data-tile-calc]").forEach((form) => {
      const areaEl = form.querySelector("[data-calc-area]");
      const wasteEl = form.querySelector("[data-calc-waste]");
      const boxEl = form.querySelector("[data-calc-cov]");
      const outTotal = form.querySelector("[data-out-total]");
      const outBoxes = form.querySelector("[data-out-boxes]");
      const outGlue = form.querySelector("[data-out-glue]");

      const calc = () => {
        const area = Math.max(0, parseFloat(areaEl?.value || "0") || 0);
        const waste = Math.max(0, parseFloat(wasteEl?.value || "10") || 0);
        const cov = Math.max(0.1, parseFloat(boxEl?.value || "1.44") || 1.44);
        const total = area * (1 + waste / 100);
        const boxes = area > 0 ? Math.ceil(total / cov) : 0;
        const glueKg = area > 0 ? Math.ceil(total * 7) : 0; const glueBags = glueKg > 0 ? Math.ceil(glueKg / 20) : 0; // 7kg/sqm for 20kg KIJA bag
        if (outTotal) outTotal.textContent = total.toFixed(1) + " م²";
        if (outBoxes) outBoxes.textContent = boxes + " کارتن";
        if (outGlue) outGlue.textContent = glueBags + " کیسه (" + glueKg + " کیلو)";
      };
      form.addEventListener("input", calc);
      form.addEventListener("change", calc);
      calc();
    });
  }

  // Quote / Cart-Inquiry Drawer
  function getQuoteItems() {
    try {
      const raw = JSON.parse(localStorage.getItem(QUOTE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (_) {
      return [];
    }
  }

  function saveQuoteItems(items) {
    try { localStorage.setItem(QUOTE_KEY, JSON.stringify(items)); } catch (_) {}
    renderQuoteDrawer();
  }

  function renderQuoteDrawer() {
    const items = getQuoteItems();
    const countBadges = document.querySelectorAll("[data-quote-count]");
    countBadges.forEach((b) => { b.textContent = String(items.length); });

    const listEl = document.getElementById("quote-items-list");
    const slugInput = document.getElementById("quote-products-input");
    if (slugInput) {
      slugInput.value = items.map((i) => i.title).join("، ");
    }
    if (!listEl) return;
    if (!items.length) {
      listEl.innerHTML = '<p style="color:var(--text-muted);font-size:0.88rem;margin:8px 0;">هنوز محصولی به لیست استعلام اضافه نکرده‌اید. می‌توانید مستقیماً فرم زیر را ارسال کنید.</p>';
      return;
    }
    listEl.innerHTML = "";
    items.forEach((item, idx) => {
      const row = document.createElement("div");
      row.className = "quote-list-item";
      const label = document.createElement("span");
      label.textContent = item.title;
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "btn btn-ghost btn-sm";
      rm.textContent = "حذف";
      rm.addEventListener("click", () => {
        const next = getQuoteItems();
        next.splice(idx, 1);
        saveQuoteItems(next);
      });
      row.append(label, rm);
      listEl.appendChild(row);
    });
  }

  function openQuoteDrawer() {
    document.getElementById("quote-drawer")?.classList.add("open");
    document.getElementById("quote-backdrop")?.classList.add("open");
    renderQuoteDrawer();
  }

  function closeQuoteDrawer() {
    document.getElementById("quote-drawer")?.classList.remove("open");
    document.getElementById("quote-backdrop")?.classList.remove("open");
  }

  function initQuoteDrawer() {
    document.addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-add-quote]");
      if (addBtn) {
        const slug = addBtn.getAttribute("data-slug") || "";
        const title = addBtn.getAttribute("data-title") || slug;
        const items = getQuoteItems();
        if (!items.some((x) => x.slug === slug)) {
          items.push({ slug, title });
          saveQuoteItems(items);
          toast("به لیست استعلام اضافه شد");
        }
        openQuoteDrawer();
        return;
      }
      if (e.target.closest("[data-open-quote]")) {
        openQuoteDrawer();
        return;
      }
      if (e.target.closest("[data-close-quote]") || e.target.id === "quote-backdrop") {
        closeQuoteDrawer();
      }
    });
    renderQuoteDrawer();
  }

  // AJAX inquiry forms
  function initInquiryForms() {
    document.querySelectorAll("[data-inquiry-form]").forEach((form) => {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const btn = form.querySelector('button[type="submit"]');
        const msgBox = form.querySelector("[data-form-status]");
        const oldText = btn ? btn.textContent : "";
        if (btn) { btn.disabled = true; btn.textContent = "در حال ثبت..."; }
        try {
          const fd = new FormData(form);
          const res = await fetch("/api/inquiry", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(Object.fromEntries(fd.entries())),
          });
          const data = await res.json();
          if (res.ok && data.ok) {
            if (msgBox) {
              msgBox.className = "alert alert-ok";
              msgBox.textContent = data.message || "درخواست استعلام شما با موفقیت ثبت شد.";
              msgBox.style.display = "block";
            }
            form.reset();
            if (form.id === "drawer-inquiry-form") saveQuoteItems([]);
            toast("درخواست شما ثبت شد");
          } else {
            throw new Error(data.error || "خطا در ثبت درخواست");
          }
        } catch (err) {
          if (msgBox) {
            msgBox.className = "alert alert-err";
            msgBox.textContent = err.message || "ارسال ناموفق بود. لطفاً دوباره تلاش کنید.";
            msgBox.style.display = "block";
          }
        } finally {
          if (btn) { btn.disabled = false; btn.textContent = oldText; }
        }
      });
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTheme();
    initCopy();
    initNav();
    initGallery();
    initCalculators();
    initQuoteDrawer();
    initInquiryForms();
  });

  window.AsamUI = { toast };
})();

;(function () {
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  document.addEventListener("DOMContentLoaded", () => {
    const catsEl = document.querySelector("[data-nav-cats]");
    const brandsEl = document.querySelector("[data-nav-brands]");
    if (!catsEl && !brandsEl) return;
    fetch("/api/nav")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        if (catsEl && Array.isArray(d.categories) && d.categories.length) {
          catsEl.innerHTML =
            '<a href="/products">همه محصولات</a>' +
            d.categories.map((c) => `<a href="/products?category=${encodeURIComponent(c.slug)}">${esc(c.name_fa)}</a>`).join("");
        }
        if (brandsEl && Array.isArray(d.brands) && d.brands.length) {
          brandsEl.innerHTML =
            '<a href="/brands">همه برندها و کارخانه‌ها</a>' +
            d.brands.map((b) => `<a href="/brand/${encodeURIComponent(b.slug)}">${b.is_exclusive ? "★ " : ""}${esc(b.name_fa)}</a>`).join("");
        }
      })
      .catch(() => {});
  });
})();
;(function () {
  try {
    const p = location.pathname || "/";
    if (p.startsWith("/admin") || p.startsWith("/api")) return;
    fetch("/api/pv", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: p }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
})();