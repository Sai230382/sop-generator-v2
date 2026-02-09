"use client";

import { useEffect, useRef, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Download } from "lucide-react";

interface MermaidRendererProps {
  syntax: string;
  title?: string;
  className?: string;
}

export function MermaidRenderer({ syntax, title, className }: MermaidRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [svgContent, setSvgContent] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      if (!containerRef.current || !syntax) return;

      try {
        setLoading(true);
        setError(null);
        setSvgContent(null);

        const mermaid = (await import("mermaid")).default;

        mermaid.initialize({
          startOnLoad: false,
          theme: "default",
          securityLevel: "loose",
          flowchart: {
            useMaxWidth: true,
            htmlLabels: true,
          },
        });

        // Use a unique ID per render to avoid Mermaid ID collisions
        const uniqueId = `mermaid-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

        const { svg } = await mermaid.render(uniqueId, syntax);
        if (!cancelled && containerRef.current) {
          containerRef.current.innerHTML = svg;
          setSvgContent(svg);
        }
        if (!cancelled) setLoading(false);
      } catch (err) {
        console.error("[MermaidRenderer] Error:", err);
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to render diagram"
          );
          setLoading(false);
        }
      }
    }

    renderDiagram();

    return () => {
      cancelled = true;
    };
  }, [syntax]);

  function downloadSvg() {
    if (!svgContent) return;
    const fileName = title
      ? title.replace(/[^a-zA-Z0-9\s-]/g, "").replace(/\s+/g, "-") + ".svg"
      : "diagram.svg";
    const blob = new Blob([svgContent], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-2">
        {title && (
          <p className="text-sm font-medium text-gray-700">{title}</p>
        )}
        {!loading && !error && svgContent && (
          <Button variant="ghost" size="sm" onClick={downloadSvg} className="text-gray-500 hover:text-gray-700">
            <Download className="h-4 w-4 mr-1" />
            SVG
          </Button>
        )}
      </div>

      {loading && <Skeleton className="h-48 w-full" />}

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-sm text-red-600 mb-2">Diagram rendering error</p>
          <pre className="text-xs text-gray-600 bg-gray-100 p-3 rounded overflow-auto max-h-40">
            {syntax}
          </pre>
        </div>
      )}

      <div
        ref={containerRef}
        className={`overflow-auto ${loading ? "hidden" : ""}`}
      />
    </div>
  );
}
