import { NextRequest, NextResponse } from "next/server";
import { store, LOCAL_USER, getUploadsDir } from "@/lib/local-store";
import { parseFile } from "@/lib/file-parser";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";
import path from "path";

export async function POST(request: NextRequest) {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const projectId = formData.get("projectId") as string;

  if (!file || !projectId) {
    return NextResponse.json(
      { error: "file and projectId are required" },
      { status: 400 }
    );
  }

  // Determine file type
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  const validTypes = ["pdf", "docx", "xlsx", "csv"];
  if (!validTypes.includes(ext)) {
    return NextResponse.json(
      { error: `Unsupported file type: ${ext}` },
      { status: 400 }
    );
  }

  // Save file to disk
  const fileId = uuidv4();
  const uploadsDir = getUploadsDir();
  const storagePath = path.join(uploadsDir, `${fileId}.${ext}`);

  const bytes = await file.arrayBuffer();
  fs.writeFileSync(storagePath, Buffer.from(bytes));

  // Create file record
  const { data: fileRecord } = store.from("files").insert({
    id: fileId,
    project_id: projectId,
    user_id: LOCAL_USER.id,
    original_name: file.name,
    file_type: ext,
    storage_path: storagePath,
    file_size_bytes: bytes.byteLength,
    parsing_status: "parsing",
    extracted_text: "",
    text_metadata: {},
    parsing_error: null,
  }).select().single();

  // Parse immediately (no separate server needed!)
  try {
    const { text, metadata } = await parseFile(storagePath, ext);

    store.from("files").update({
      extracted_text: text,
      text_metadata: metadata,
      parsing_status: "parsed",
    }).eq("id", fileId).single();
  } catch (err) {
    store.from("files").update({
      parsing_status: "failed",
      parsing_error: err instanceof Error ? err.message : "Parse failed",
    }).eq("id", fileId).single();
  }

  return NextResponse.json(fileRecord, { status: 201 });
}
