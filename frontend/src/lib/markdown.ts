const escapeHtml = (value: string) =>
  value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const sanitizeHref = (rawUrl: string): string | null => {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (!["http:", "https:", "mailto:"].includes(parsed.protocol)) {
      return null;
    }
    return escapeHtml(parsed.toString());
  } catch {
    return null;
  }
};

const renderInline = (value: string) => {
  let output = escapeHtml(value);
  output = output.replace(/`([^`]+)`/g, "<code>$1</code>");
  output = output.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  output = output.replace(/\*(?!\s)([^*]+?)\*(?!\w)/g, "<em>$1</em>");
  output = output.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_match, label: string, rawUrl: string) => {
    const unescapedUrl = rawUrl
      .replace(/&amp;/g, "&")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
    const safeHref = sanitizeHref(unescapedUrl);
    if (!safeHref) return label;
    return `<a href="${safeHref}" target="_blank" rel="noopener noreferrer">${label}</a>`;
  });
  return output;
};

export const renderMarkdownToHtml = (markdown: string) => {
  const lines = markdown.split(/\r?\n/);
  const output: string[] = [];
  let inList = false;
  let inCode = false;

  const closeList = () => {
    if (inList) {
      output.push("</ul>");
      inList = false;
    }
  };

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("```")) {
      closeList();
      if (!inCode) {
        inCode = true;
        output.push("<pre><code>");
      } else {
        inCode = false;
        output.push("</code></pre>");
      }
      return;
    }

    if (inCode) {
      output.push(`${escapeHtml(line)}\n`);
      return;
    }

    if (!trimmed) {
      closeList();
      return;
    }

    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      closeList();
      const level = Math.min(6, Math.max(1, headingMatch[1].length));
      output.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`);
      return;
    }

    const listMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (listMatch) {
      if (!inList) {
        output.push("<ul>");
        inList = true;
      }
      output.push(`<li>${renderInline(listMatch[1])}</li>`);
      return;
    }

    closeList();
    output.push(`<p>${renderInline(trimmed)}</p>`);
  });

  if (inCode) {
    output.push("</code></pre>");
  }
  closeList();

  return output.join("");
};
