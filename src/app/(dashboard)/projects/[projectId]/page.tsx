"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Header } from "@/components/layout/header";
import { FileUploader } from "@/components/features/files/file-uploader";
import { GenerationProgress } from "@/components/features/sops/generation-progress";
import { MermaidRenderer } from "@/components/features/diagrams/mermaid-renderer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sparkles, FileText, Trash2 } from "lucide-react";
import Link from "next/link";
import type { Project, UploadedFile, SOP, Diagram } from "@/types";

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;

  const [project, setProject] = useState<Project | null>(null);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [sops, setSOPs] = useState<SOP[]>([]);
  const [contextGraph, setContextGraph] = useState<Diagram | null>(null);
  const [loading, setLoading] = useState(true);
  const [generatingJobId, setGeneratingJobId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [projectData, filesData, sopsData] = await Promise.all([
        fetch(`/api/projects/${projectId}`).then((r) => r.json()),
        fetch(`/api/projects/${projectId}/files`).then((r) => r.json()),
        fetch(`/api/projects/${projectId}/sops`).then((r) => r.json()),
      ]);

      if (projectData && !projectData.error) setProject(projectData);
      if (Array.isArray(filesData)) setFiles(filesData);
      if (Array.isArray(sopsData)) {
        setSOPs(sopsData);
        // Look for context graph across all SOPs' diagrams
        if (sopsData.length > 0) {
          const allDiagramResults = await Promise.all(
            sopsData.map((s: SOP) =>
              fetch(`/api/sops/${s.id}/diagrams`).then((r) => r.json())
            )
          );
          for (const diagramsData of allDiagramResults) {
            if (Array.isArray(diagramsData)) {
              const cg = diagramsData.find(
                (d: Diagram) => d.diagram_type === "context_graph"
              );
              if (cg) {
                setContextGraph(cg);
                break;
              }
            }
          }
        }
      }
    } catch {
      // Silently handle errors
    }
    setLoading(false);
  }, [projectId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleGenerate() {
    try {
      const res = await fetch("/api/sops/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ projectId }),
      });

      if (res.ok) {
        const { jobId } = await res.json();
        setGeneratingJobId(jobId);
      } else {
        const err = await res.json();
        alert(err.error || "Failed to start generation");
      }
    } catch {
      alert("Failed to start generation");
    }
  }

  async function handleDeleteFile(fileId: string) {
    await fetch(`/api/files/${fileId}`, { method: "DELETE" });
    setFiles((prev) => prev.filter((f) => f.id !== fileId));
  }

  function handleGenerationComplete() {
    setGeneratingJobId(null);
    loadData();
  }

  if (loading) {
    return (
      <>
        <Header title="Loading..." />
        <div className="p-6 animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/3" />
          <div className="h-64 bg-gray-200 rounded" />
        </div>
      </>
    );
  }

  if (!project) {
    return (
      <>
        <Header title="Not Found" />
        <div className="p-6 text-center text-gray-500">Project not found</div>
      </>
    );
  }

  return (
    <>
      <Header title={project.name} />
      <div className="p-6 space-y-6">
        {/* Generation Progress */}
        {generatingJobId && (
          <Card>
            <CardContent className="pt-6">
              <GenerationProgress
                jobId={generatingJobId}
                onComplete={handleGenerationComplete}
                onError={() => setGeneratingJobId(null)}
              />
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="files">
          <TabsList>
            <TabsTrigger value="files">Files ({files.length})</TabsTrigger>
            <TabsTrigger value="sops">SOPs ({sops.length})</TabsTrigger>
            {contextGraph && (
              <TabsTrigger value="context">Context Graph</TabsTrigger>
            )}
          </TabsList>

          <TabsContent value="files" className="space-y-4">
            <FileUploader projectId={projectId} onUploadComplete={loadData} />

            {files.length > 0 && (
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-base">Uploaded Files</CardTitle>
                    <Button
                      onClick={handleGenerate}
                      disabled={!!generatingJobId || files.length === 0}
                    >
                      <Sparkles className="h-4 w-4 mr-1" />
                      Generate SOPs
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {files.map((file) => (
                      <div
                        key={file.id}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <FileText className="h-4 w-4 text-gray-400" />
                          <div>
                            <p className="text-sm font-medium">
                              {file.original_name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {(file.file_size_bytes / 1024).toFixed(1)} KB
                              {" · "}
                              <Badge
                                variant={
                                  file.parsing_status === "parsed"
                                    ? "default"
                                    : file.parsing_status === "failed"
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="text-xs"
                              >
                                {file.parsing_status}
                              </Badge>
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteFile(file.id)}
                        >
                          <Trash2 className="h-3 w-3 text-gray-400" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          <TabsContent value="sops">
            {sops.length === 0 ? (
              <Card>
                <CardContent className="py-12 text-center">
                  <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">
                    No SOPs generated yet. Upload files and click "Generate SOPs".
                  </p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {sops.map((sop) => (
                  <Link
                    key={sop.id}
                    href={`/projects/${projectId}/sops/${sop.id}`}
                  >
                    <Card className="hover:shadow-md transition-shadow cursor-pointer h-full">
                      <CardHeader>
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-base">
                              {sop.title}
                            </CardTitle>
                            {sop.source_process && (
                              <p className="text-xs text-gray-500 mt-1">
                                Process: {sop.source_process}
                              </p>
                            )}
                          </div>
                          <div className="flex flex-col items-end gap-1">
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
                              >
                                {sop.confidence_score}%{" "}
                                {sop.confidence_score >= 90
                                  ? "Strong"
                                  : sop.confidence_score >= 70
                                  ? "Good"
                                  : sop.confidence_score >= 50
                                  ? "Moderate"
                                  : "Weak"}
                              </span>
                            )}
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-xs text-gray-500">
                          {sop.sections?.length || 0} sections · v{sop.version}
                          {" · "}
                          {new Date(sop.created_at).toLocaleDateString()}
                        </p>
                        {sop.confidence_reason && (
                          <p className="text-xs text-gray-400 mt-1 italic">
                            {sop.confidence_reason}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </TabsContent>

          {contextGraph && (
            <TabsContent value="context">
              <Card>
                <CardHeader>
                  <CardTitle className="text-base">
                    Project Context Graph
                  </CardTitle>
                  <p className="text-sm text-gray-500">
                    Shows how all SOPs relate to each other — shared resources,
                    dependencies, and handoffs
                  </p>
                </CardHeader>
                <CardContent>
                  <MermaidRenderer
                    syntax={contextGraph.mermaid_syntax}
                    title={contextGraph.title}
                  />
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </div>
    </>
  );
}
