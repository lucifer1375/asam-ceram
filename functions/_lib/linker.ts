import { escAttr, escHtml, safeUrl } from "./security";

export interface InternalLinkRule {
  keyword: string;
  target_url: string;
  title_attr: string;
  priority: number;
  max_per_page: number;
}

export async function loadInternalLinks(db: D1Database): Promise<InternalLinkRule[]> {
  try {
    const res = await db
      .prepare(
        "SELECT keyword, target_url, title_attr, priority, max_per_page FROM internal_links WHERE is_active = 1 ORDER BY priority DESC, length(keyword) DESC"
      )
      .all<InternalLinkRule>();
    return res.results || [];
  } catch {
    return [];
  }
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Safely injects contextual keyword -> URL links into HTML content
 * without ever modifying inside existing <a>, <h1-6>, or HTML tags.
 */
export function injectInternalLinks(
  html: string,
  rules: InternalLinkRule[],
  currentPath = ""
): string {
  if (!html || !rules.length) return html;
  const used = new Map<string, number>();

  // Split HTML into tags vs text chunks
  const tokens = html.split(/(<[^>]+>)/g);
  let insideAnchor = 0;
  let insideHeading = 0;

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (tok.startsWith("<")) {
      if (/^<a\b/i.test(tok)) insideAnchor++;
      else if (/^<\/a>/i.test(tok)) insideAnchor = Math.max(0, insideAnchor - 1);
      else if (/^<h[1-6]\b/i.test(tok)) insideHeading++;
      else if (/^<\/h[1-6]>/i.test(tok)) insideHeading = Math.max(0, insideHeading - 1);
      continue;
    }
    if (insideAnchor > 0 || insideHeading > 0 || !tok.trim()) continue;

    let text = tok;
    for (const rule of rules) {
      const kw = (rule.keyword || "").trim();
      const target = safeUrl(rule.target_url, "");
      if (!kw || !target) continue;
      if (currentPath && target === currentPath) continue;
      const count = used.get(kw) || 0;
      const maxPerPage = Math.max(1, Number(rule.max_per_page) || 1);
      if (count >= maxPerPage) continue;

      const re = new RegExp(escapeRegExp(kw));
      if (re.test(text)) {
        const isExt = /^https?:\/\//i.test(target);
        const rel = isExt ? ' rel="noopener noreferrer"' : "";
        const anchor = `<a class="ctx-link" href="${escAttr(target)}" title="${escAttr(rule.title_attr || kw)}"${rel}>${escHtml(kw)}</a>`;
        // Replace single occurrence in this text segment safely using placeholder token
        text = text.replace(re, anchor);
        used.set(kw, count + 1);
        break; // Avoid double-wrapping inside already-injected anchor tag in same chunk
      }
    }
    tokens[i] = text;
  }

  return tokens.join("");
}
