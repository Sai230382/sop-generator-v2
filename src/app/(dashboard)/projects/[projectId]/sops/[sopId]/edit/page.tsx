"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Save, Sparkles, ArrowLeft, Loader2 } from "lucide-react";
import type { SOP, SOPSection } from "@/types";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

export default function SOPEditorPage() {
  const params = useParams();
  const router = useRouter();
  const sopId = params.sopId as string;
  const projectId = params.projectId as string;

  const [sop, setSop] = useState<SOP | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeSection, setActiveSection] = useState<string>("");
  const [editedContent, setEditedContent] = useState<Record<string, string>>(
    {}
  );
  const [regenerating, setRegenerating] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState<Record<string, boolean>>({});

  useEffect(() => {
    async function load() {
      try {
        const data = await fetch(`/api/sops/${sopId}`).then((r) => r.json());

        if (data && !data.error) {
          setSop(data);
          const contentMap: Record<string, string> = {};
          (data.sections || []).forEach((s: SOPSection) => {
            contentMap[s.id] = s.content;
          });
          setEditedContent(contentMap);
          if (data.sections?.length > 0) {
            setActiveSection(data.sections[0].id);
          }
        }
      } catch {
        // Silently handle errors
      }
      setLoading(false);
    }
    load();
  }, [sopId]);

  const handleSave = useCallback(async () => {
    if (!sop) return;
    setSaving(true);

    const updatedSections = sop.sections.map((s) => ({
      ...s,
      content: editedContent[s.id] ?? s.content,
    }));

    try {
      const res = await fetch(`/api/sops/${sopId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sections: updatedSections }),
      });

      if (res.ok) {
        setSop({ ...sop, sections: updatedSections });
      }
    } catch {
      // Silently handle errors
    }
    setSaving(false);
  }, [sop, editedContent, sopId]);

  async function handleRegenerate(sectionId: string) {
    if (!sop) return;
    setRegenerating(sectionId);

    try {
      const res = await fetch(`/api/sops/${sopId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          _action: "regenerate_section",
          section_id: sectionId,
        }),
      });

      if (res.ok) {
        const data = await fetch(`/api/sops/${sopId}`).then((r) => r.json());
        if (data && !data.error) {
          setSop(data);
          const section = data.sections.find(
            (s: SOPSection) => s.id === sectionId
          );
          if (section) {
            setEditedContent((prev) => ({
              ...prev,
              [sectionId]: section.content,
            }));
          }
        }
      }
    } catch {
      // Silently handle error
    } finally {
      setRegenerating(null);
    }
  }

  if (loading) {
    return (
      <>
        <Header title="Loading editor..." />
        <div className="p-6 animate-pulse">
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
  const currentSection = sections.find((s) => s.id === activeSection);

  return (
    <>
      <Header title={`Editing: ${sop.title}`} />
      <div className="flex flex-1 overflow-hidden">
        {/* Section List */}
        <aside className="w-64 border-r bg-white flex-shrink-0">
          <div className="p-4">
            <Button
              variant="ghost"
              size="sm"
              className="mb-4"
              onClick={() =>
                router.push(`/projects/${projectId}/sops/${sopId}`)
              }
            >
              <ArrowLeft className="h-3 w-3 mr-1" />
              Back to viewer
            </Button>

            <p className="text-xs font-semibold text-gray-500 uppercase mb-3">
              Sections
            </p>
            <ScrollArea className="h-[calc(100vh-14rem)]">
              <nav className="space-y-1">
                {sections.map((section) => (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id)}
                    className={`block w-full text-left px-3 py-2 text-sm rounded transition-colors ${
                      activeSection === section.id
                        ? "bg-blue-50 text-blue-700 font-medium"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {section.title}
                    {editedContent[section.id] !== section.content && (
                      <span className="ml-1 text-yellow-500">*</span>
                    )}
                  </button>
                ))}
              </nav>
            </ScrollArea>
          </div>
        </aside>

        {/* Editor */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Toolbar */}
          <div className="border-b bg-white px-6 py-3 flex items-center gap-3">
            <span className="text-sm font-medium text-gray-700">
              {currentSection?.title}
            </span>
            <div className="flex-1" />

            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                setPreviewMode((prev) => ({
                  ...prev,
                  [activeSection]: !prev[activeSection],
                }))
              }
            >
              {previewMode[activeSection] ? "Edit" : "Preview"}
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => handleRegenerate(activeSection)}
              disabled={regenerating === activeSection}
            >
              {regenerating === activeSection ? (
                <Loader2 className="h-3 w-3 mr-1 animate-spin" />
              ) : (
                <Sparkles className="h-3 w-3 mr-1" />
              )}
              Regenerate
            </Button>

            <Button size="sm" onClick={handleSave} disabled={saving}>
              <Save className="h-3 w-3 mr-1" />
              {saving ? "Saving..." : "Save"}
            </Button>
          </div>

          {/* Content area */}
          <div className="flex-1 overflow-auto p-6">
            {currentSection && (
              <div className="max-w-4xl mx-auto">
                {previewMode[activeSection] ? (
                  <div className="prose prose-sm max-w-none">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {editedContent[activeSection] || currentSection.content}
                    </ReactMarkdown>
                  </div>
                ) : (
                  <Textarea
                    value={
                      editedContent[activeSection] ?? currentSection.content
                    }
                    onChange={(e) =>
                      setEditedContent((prev) => ({
                        ...prev,
                        [activeSection]: e.target.value,
                      }))
                    }
                    className="min-h-[600px] font-mono text-sm"
                    placeholder="Section content (Markdown supported)"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
