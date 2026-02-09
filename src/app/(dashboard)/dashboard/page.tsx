"use client";

import { useEffect, useState } from "react";
import { Header } from "@/components/layout/header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FolderKanban, FileText, FileUp, Clock } from "lucide-react";
import Link from "next/link";
import type { Project, SOP } from "@/types";

export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [recentSOPs, setRecentSOPs] = useState<SOP[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const projectsData = await fetch("/api/projects").then((r) => r.json());
        setProjects(Array.isArray(projectsData) ? projectsData : []);

        // Get recent SOPs from all projects
        const allSOPs: SOP[] = [];
        for (const p of (projectsData || []).slice(0, 5)) {
          const sops = await fetch(`/api/projects/${p.id}/sops`).then((r) =>
            r.json()
          );
          if (Array.isArray(sops)) {
            allSOPs.push(...sops.map((s: SOP) => ({ ...s, project_id: p.id })));
          }
        }
        allSOPs.sort(
          (a, b) =>
            new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
        );
        setRecentSOPs(allSOPs.slice(0, 5));
      } catch {
        // Silently handle errors
      }
      setLoading(false);
    }
    load();
  }, []);

  const totalFiles = projects.reduce((sum, p) => sum + (p.file_count || 0), 0);
  const totalSOPs = projects.reduce((sum, p) => sum + (p.sop_count || 0), 0);

  return (
    <>
      <Header title="Dashboard" />
      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Projects
              </CardTitle>
              <FolderKanban className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{projects.length}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                SOPs Generated
              </CardTitle>
              <FileText className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalSOPs}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Files Uploaded
              </CardTitle>
              <FileUp className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalFiles}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-gray-500">
                Active Projects
              </CardTitle>
              <Clock className="h-4 w-4 text-gray-400" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {projects.filter((p) => p.status === "active").length}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Recent SOPs */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Recent SOPs</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
                ))}
              </div>
            ) : recentSOPs.length === 0 ? (
              <p className="text-sm text-gray-500">
                No SOPs generated yet.{" "}
                <Link href="/projects/new" className="text-blue-600 hover:underline">
                  Create a project
                </Link>{" "}
                to get started.
              </p>
            ) : (
              <div className="space-y-2">
                {recentSOPs.map((sop) => (
                  <Link
                    key={sop.id}
                    href={`/projects/${sop.project_id}/sops/${sop.id}`}
                    className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    <div>
                      <p className="text-sm font-medium">{sop.title}</p>
                      <p className="text-xs text-gray-500">
                        {sop.source_process && `Process: ${sop.source_process} · `}
                        {new Date(sop.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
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
                          {sop.confidence_score}%
                        </span>
                      )}
                      <span className="text-xs text-gray-400">{sop.status}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
