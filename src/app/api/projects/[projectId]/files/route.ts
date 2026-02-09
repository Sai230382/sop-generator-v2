import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/local-store";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;

  const { data: files } = store
    .from("files")
    .select("*")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .execute();

  return NextResponse.json(files || []);
}
