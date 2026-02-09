"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { MermaidRenderer } from "@/components/features/diagrams/mermaid-renderer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Pencil, Download, Globe } from "lucide-react";
import type { SOP, SOPSection, Diagram } from "@/types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { exportSOPAsHTML } from "@/lib/html-export";

export default function SOPViewerPage() {
  const params = useParams();
  const router = useRouter();
  const sopId = params.sopId as string;
  const projectId = params.projectId as string;

  const [sop, setSop] = useState<SOP | null>(null);
  const [diagrams, setDiagrams] = useState<Diagram[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeSection, setActiveSection] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [sopData, diagramsData] = await Promise.all([
          fetch(`/api/sops/${sopId}`).then((r) => r.json()),
          fetch(`/api/sops/${sopId}/diagrams`).then((r) => r.json()),
        ]);

        if (sopData && !sopData.error) {
          setSop(sopData);
          if (sopData.sections?.length > 0) {
            setActiveSection(sopData.sections[0].id);
          }
        }
        if (Array.isArray(diagramsData)) setDiagrams(diagramsData);
      } catch {
        // Silently handle errors
      }
      setLoading(false);
    }
    load();
  }, [sopId]);

  async function handleStatusChange(status: string) {
    if (!sop) return;
    await fetch(`/api/sops/${sopId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setSop({ ...sop, status: status as SOP["status"] });
  }

  function handleExportHTML() {
    if (!sop) return;
    exportSOPAsHTML(sop, diagrams);
  }

  async function handleExportDOCX() {
    if (!sop) return;
    setExporting(true);
    try {
      const response = await fetch(
        `/api/sops/${sopId}/export?format=docx`
      );
      if (!response.ok) throw new Error("Export failed");

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${sop.title || "SOP"}.docx`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  }

  if (loading) {
    return (
      <>
        <Header title="Loading..." />
        <div className="p-6 animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/2" />
          <div className="h-96 bg-gray-200 rounded" />
        </div>
      </>
    );
  }

  if (!sop) {
    return (
      <>
        <Header title="Not Found" />
        <div className="p-6 text-center text-gray-500">SOP not found</div>
      </>
    );
  }

  const sections: SOPSection[] = sop.sections || [];
  // Filter out context_graph diagrams (shown on project page)
  const sopDiagrams = diagrams.filter(
    (d) => d.diagram_type !== "context_graph"
  );

  return (
    <>
      <Header title={sop.title} />
      <div className="flex flex-1 overflow-hidden">
        {/* Table of Contents Sidebar */}
        <aside className="w-64 border-r bg-white flex-shrink-0">
          <div className="p-4">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-3">
              Table of Contents
            </p>
            <ScrollArea className="h-[calc(100vh-12rem)]">
              <nav className="space-y-1">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => {
                      setActiveSection(section.id);
                      document
                        .getElementById(`section-${section.id}`)
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`block w-full text-left px-3 py-1.5 text-sm rounded transition-colors ${
                      activeSection === section.id
                        ? "bg-blue-50 text-blue-700 font-medium"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {section.title}
                  </button>
                ))}
                {sopDiagrams.length > 0 && (
                  <button
                    onClick={() => {
                      setActiveSection("diagrams");
                      document
                        .getElementById("section-diagrams")
                        ?.scrollIntoView({ behavior: "smooth" });
                    }}
                    className={`block w-full text-left px-3 py-1.5 text-sm rounded transition-colors ${
                      activeSection === "diagrams"
                        ? "bg-blue-50 text-blue-700 font-medium"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    Diagrams
                  </button>
                )}
              </nav>
            </ScrollArea>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 overflow-auto">
          {/* Toolbar */}
          <div className="sticky top-0 bg-white border-b px-6 py-3 flex items-center gap-3 z-10">
            <Badge
              variant={
                sop.status === "approved"
                  ? "default"
                  : sop.status === "review"
                  ? "secondary"
                  : "outline"
              }
            >
              {sop.status}
            </Badge>

            {sop.confidence_score > 0 && (
              <span
                className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                  sop.confidence_score >= 90
                    ? "bg-green-100 text-green-700"
                    : sop.confidence_score >= 70
                    ? "bg-blue-100 text-blue-700"
                    : sop.confidence_score >= 50
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-red-100 text-red-700"
                }`}
                title={sop.confidence_reason}
              >
                {sop.confidence_score}% Confidence
              </span>
            )}

            <Select value={sop.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-36 h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="review">In Review</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex-1" />

            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                router.push(`/projects/${projectId}/sops/${sopId}/edit`)
              }
            >
              <Pencil className="h-3 w-3 mr-1" />
              Edit
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleExportHTML}
            >
              <Globe className="h-3 w-3 mr-1" />
              HTML
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={handleExportDOCX}
              disabled={exporting}
            >
              <Download className="h-3 w-3 mr-1" />
              Word
            </Button>
          </div>

          {/* SOP Content */}
          <div className="max-w-4xl mx-auto p-8 space-y-8">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold">{sop.title}</h1>
              <p className="text-sm text-gray-500 mt-1">
                Version {sop.version}
                {sop.source_process && ` · Process: ${sop.source_process}`}
                {" · "}
                {sop.status}
              </p>
              {sop.confidence_reason && (
                <p className="text-xs text-gray-400 mt-2 italic">
                  {sop.confidence_reason}
                </p>
              )}
            </div>

            {sections.map((section) => (
              <div key={section.id} id={`section-${section.id}`}>
                <h2 className="text-xl font-semibold mb-4 text-gray-900">
                  {section.title}
                </h2>
                <div className="prose prose-sm max-w-none text-gray-700">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {section.content}
                  </ReactMarkdown>
                </div>
                <Separator className="mt-8" />
              </div>
            ))}

            {/* Diagrams Section */}
            {sopDiagrams.length > 0 && (
              <div id="section-diagrams">
                <h2 className="text-xl font-semibold mb-4 text-gray-900">
                  Process Diagrams
                </h2>
                <div className="space-y-6">
                  {sopDiagrams.map((diagram) => (
                    <div
                      key={diagram.id}
                      className="border rounded-lg p-4 bg-white"
                    >
                      <MermaidRenderer
                        syntax={diagram.mermaid_syntax}
                        title={diagram.title}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
