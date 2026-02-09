import { NextRequest, NextResponse } from "next/server";
import { store, LOCAL_USER } from "@/lib/local-store";
import fs from "fs";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;

  const { data: file } = store
    .from("files")
    .select("*")
    .eq("id", fileId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (!file) {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  return NextResponse.json(file);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ fileId: string }> }
) {
  const { fileId } = await params;

  const { data: file } = store
    .from("files")
    .select("*")
    .eq("id", fileId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (file && file.storage_path) {
    try {
      fs.unlinkSync(file.storage_path as string);
    } catch {
      // File may already be deleted
    }
  }

  store.from("files").delete().eq("id", fileId).execute();

  return NextResponse.json({ success: true });
}
