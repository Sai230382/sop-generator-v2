/**
 * Client-side HTML export for SOPs.
 * Generates a self-contained HTML file with:
 * - Embedded CSS (professional styling)
 * - Mermaid CDN for diagram rendering
 * - Sticky sidebar TOC
 * - Collapsible sections
 * - Dark/light mode toggle
 * - Print-friendly styles
 * - Confidence score badge
 */

import type { SOP, SOPSection, Diagram } from "@/types";
import { marked } from "marked";

export function exportSOPAsHTML(sop: SOP, diagrams: Diagram[] = []) {
  const sections: SOPSection[] = sop.sections || [];
  const title = sop.title || "Standard Operating Procedure";

  // Convert markdown sections to HTML
  const sectionHtmlBlocks = sections
    .map((section) => {
      const contentHtml = marked.parse(section.content || "", { async: false }) as string;
      return `
      <details class="sop-section" id="section-${section.id}" open>
        <summary class="section-heading">${escapeHtml(section.title)}</summary>
        <div class="section-content prose">${contentHtml}</div>
      </details>`;
    })
    .join("\n");

  // Filter out context graph (shown separately)
  const sopDiagrams = diagrams.filter((d) => d.diagram_type !== "context_graph");

  // Generate diagram blocks
  const diagramBlocks = sopDiagrams.length > 0
    ? `
    <details class="sop-section" id="section-diagrams" open>
      <summary class="section-heading">Process Diagrams</summary>
      <div class="section-content">
        ${sopDiagrams.map((d) => `
          <div class="diagram-block">
            <h3>${escapeHtml(d.title)}</h3>
            <pre class="mermaid">${escapeHtml(d.mermaid_syntax)}</pre>
          </div>
        `).join("\n")}
      </div>
    </details>`
    : "";

  // Build TOC links
  const tocLinks = sections
    .map((s) => `<a href="#section-${s.id}" class="toc-link">${escapeHtml(s.title)}</a>`)
    .join("\n");
  const diagramTocLink = sopDiagrams.length > 0
    ? `<a href="#section-diagrams" class="toc-link">Process Diagrams</a>`
    : "";

  // Confidence badge HTML
  const confidenceBadge = sop.confidence_score > 0
    ? `<div class="confidence-badge" style="background: ${
        sop.confidence_score >= 90 ? '#dcfce7; color: #166534' :
        sop.confidence_score >= 70 ? '#dbeafe; color: #1e40af' :
        sop.confidence_score >= 50 ? '#fef9c3; color: #854d0e' :
        '#fee2e2; color: #991b1b'
      }">
        ${sop.confidence_score}% Confidence
        ${sop.confidence_reason ? ` — ${escapeHtml(sop.confidence_reason)}` : ''}
      </div>`
    : "";

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(title)}</title>
  <script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"><\/script>
  <style>
    :root {
      --bg: #ffffff; --bg-sidebar: #f8fafc; --text: #1e293b; --text-muted: #64748b;
      --border: #e2e8f0; --accent: #3b82f6; --accent-light: #eff6ff;
      --heading: #0f172a; --code-bg: #f1f5f9; --shadow: rgba(0,0,0,0.06);
    }
    [data-theme="dark"] {
      --bg: #0f172a; --bg-sidebar: #1e293b; --text: #e2e8f0; --text-muted: #94a3b8;
      --border: #334155; --accent: #60a5fa; --accent-light: #1e3a5f;
      --heading: #f1f5f9; --code-bg: #1e293b; --shadow: rgba(0,0,0,0.3);
    }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: var(--bg); color: var(--text); line-height: 1.7;
      display: flex; min-height: 100vh;
    }
    .sidebar {
      width: 260px; background: var(--bg-sidebar); border-right: 1px solid var(--border);
      padding: 24px 16px; position: fixed; top: 0; left: 0; bottom: 0;
      overflow-y: auto; z-index: 10;
    }
    .sidebar-title { font-size: 13px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 12px; }
    .toc-link {
      display: block; padding: 6px 12px; font-size: 13px; color: var(--text-muted);
      text-decoration: none; border-radius: 6px; margin-bottom: 2px; transition: all 0.15s;
    }
    .toc-link:hover { background: var(--accent-light); color: var(--accent); }
    .theme-toggle {
      margin-top: 24px; padding: 8px 12px; width: 100%; border: 1px solid var(--border);
      border-radius: 6px; background: var(--bg); color: var(--text); cursor: pointer;
      font-size: 13px; transition: all 0.15s;
    }
    .theme-toggle:hover { border-color: var(--accent); }
    .main { margin-left: 260px; flex: 1; max-width: 900px; padding: 48px 40px; }
    .doc-header { text-align: center; margin-bottom: 40px; padding-bottom: 24px; border-bottom: 2px solid var(--border); }
    .doc-header h1 { font-size: 28px; font-weight: 800; color: var(--heading); margin-bottom: 8px; }
    .doc-header .meta { font-size: 13px; color: var(--text-muted); }
    .confidence-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; margin-top: 8px; }
    .sop-section { margin-bottom: 8px; border: 1px solid var(--border); border-radius: 8px; overflow: hidden; }
    .section-heading {
      padding: 14px 20px; font-size: 16px; font-weight: 700; color: var(--heading);
      cursor: pointer; background: var(--bg-sidebar); list-style: none;
      display: flex; align-items: center; gap: 8px; user-select: none;
    }
    .section-heading::before { content: '▸'; transition: transform 0.2s; display: inline-block; font-size: 12px; }
    details[open] > .section-heading::before { transform: rotate(90deg); }
    .section-heading::-webkit-details-marker { display: none; }
    .section-content { padding: 20px 24px; }
    .prose { font-size: 14px; line-height: 1.8; }
    .prose h1, .prose h2, .prose h3 { color: var(--heading); margin: 24px 0 12px; }
    .prose h1 { font-size: 22px; } .prose h2 { font-size: 18px; } .prose h3 { font-size: 15px; }
    .prose p { margin-bottom: 12px; }
    .prose ul, .prose ol { margin: 12px 0; padding-left: 24px; }
    .prose li { margin-bottom: 4px; }
    .prose table { width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 13px; }
    .prose th, .prose td { padding: 8px 12px; border: 1px solid var(--border); text-align: left; }
    .prose th { background: var(--bg-sidebar); font-weight: 600; }
    .prose code { background: var(--code-bg); padding: 2px 6px; border-radius: 4px; font-size: 13px; }
    .prose pre { background: var(--code-bg); padding: 16px; border-radius: 8px; overflow-x: auto; margin: 16px 0; }
    .prose blockquote { border-left: 3px solid var(--accent); padding-left: 16px; color: var(--text-muted); margin: 16px 0; }
    .prose strong { color: var(--heading); }
    .diagram-block { margin: 20px 0; padding: 16px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg); text-align: center; }
    .diagram-block h3 { font-size: 14px; font-weight: 600; margin-bottom: 12px; color: var(--heading); }
    .mermaid { font-size: 14px; }
    .doc-footer { margin-top: 48px; padding-top: 16px; border-top: 1px solid var(--border); text-align: center; font-size: 12px; color: var(--text-muted); }
    @media print {
      .sidebar { display: none; }
      .main { margin-left: 0; max-width: 100%; padding: 20px; }
      .sop-section { break-inside: avoid; border: none; }
      details[open] > .section-heading { background: none; border-bottom: 1px solid #ccc; }
      .theme-toggle { display: none; }
      body { background: white; color: black; }
    }
    @media (max-width: 768px) {
      .sidebar { display: none; }
      .main { margin-left: 0; padding: 20px 16px; }
    }
  </style>
</head>
<body>
  <aside class="sidebar">
    <div class="sidebar-title">Table of Contents</div>
    ${tocLinks}
    ${diagramTocLink}
    <button class="theme-toggle" onclick="toggleTheme()">Toggle Dark/Light Mode</button>
  </aside>

  <main class="main">
    <div class="doc-header">
      <h1>${escapeHtml(title)}</h1>
      <div class="meta">
        Version ${escapeHtml(sop.version)} &middot; ${sop.source_process ? `Process: ${escapeHtml(sop.source_process)} &middot; ` : ""}${new Date(sop.created_at).toLocaleDateString()}
      </div>
      ${confidenceBadge}
    </div>

    ${sectionHtmlBlocks}
    ${diagramBlocks}

    <div class="doc-footer">
      Generated by SOP Generator &middot; ${new Date().toLocaleDateString()}
    </div>
  </main>

  <script>
    function toggleTheme() {
      const body = document.documentElement;
      const current = body.getAttribute('data-theme');
      body.setAttribute('data-theme', current === 'dark' ? 'light' : 'dark');
    }
    document.addEventListener('DOMContentLoaded', function() {
      mermaid.initialize({ startOnLoad: true, theme: 'default', securityLevel: 'loose' });
    });
  <\/script>
</body>
</html>`;

  // Download
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${title.replace(/[^a-zA-Z0-9\s-]/g, "").replace(/\s+/g, "-")}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
