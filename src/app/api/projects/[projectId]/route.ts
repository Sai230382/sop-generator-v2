import { NextRequest, NextResponse } from "next/server";
import { store, LOCAL_USER } from "@/lib/local-store";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;

  const { data: project } = store
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (!project) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  return NextResponse.json(project);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const body = await request.json();

  const { data: updated } = store
    .from("projects")
    .update(body)
    .eq("id", projectId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (!updated) {
    return NextResponse.json({ error: "Project not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;

  store.from("projects").delete().eq("id", projectId).execute();
  store.from("files").delete().eq("project_id", projectId).execute();
  store.from("sops").delete().eq("project_id", projectId).execute();
  store.from("diagrams").delete().eq("project_id", projectId).execute();
  store.from("jobs").delete().eq("project_id", projectId).execute();

  return NextResponse.json({ success: true });
}
