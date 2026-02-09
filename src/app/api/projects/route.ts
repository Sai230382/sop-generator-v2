import { NextRequest, NextResponse } from "next/server";
import { store, LOCAL_USER } from "@/lib/local-store";

export async function GET() {
  const { data: projects } = store
    .from("projects")
    .select("*")
    .eq("user_id", LOCAL_USER.id)
    .order("created_at", { ascending: false })
    .execute();

  // Add file and SOP counts
  const enriched = (projects || []).map((p) => {
    const { data: files } = store
      .from("files")
      .select("*")
      .eq("project_id", p.id)
      .execute();
    const { data: sops } = store
      .from("sops")
      .select("*")
      .eq("project_id", p.id)
      .execute();
    return {
      ...p,
      file_count: files?.length || 0,
      sop_count: sops?.length || 0,
    };
  });

  return NextResponse.json(enriched);
}

export async function POST(request: NextRequest) {
  const body = await request.json();

  const { data: project } = store.from("projects").insert({
    user_id: LOCAL_USER.id,
    name: body.name || "Untitled Project",
    description: body.description || "",
    status: "active",
    tags: body.tags || [],
  }).select().single();

  return NextResponse.json(project, { status: 201 });
}
