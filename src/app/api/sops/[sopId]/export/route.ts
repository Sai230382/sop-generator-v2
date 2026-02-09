import { NextRequest, NextResponse } from "next/server";
import { store, LOCAL_USER } from "@/lib/local-store";
import { generateDOCX } from "@/lib/docx-export";
import type { SOP } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sopId: string }> }
) {
  const { sopId } = await params;
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") || "docx";

  if (format !== "docx") {
    return NextResponse.json(
      { error: "Only docx format is supported. Use client-side HTML export for HTML." },
      { status: 400 }
    );
  }

  const { data: sop } = store
    .from("sops")
    .select("*")
    .eq("id", sopId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (!sop) {
    return NextResponse.json({ error: "SOP not found" }, { status: 404 });
  }

  try {
    const buffer = await generateDOCX(sop as unknown as SOP);
    const uint8 = new Uint8Array(buffer);

    return new NextResponse(uint8, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "Content-Disposition": `attachment; filename="${sop.title}.docx"`,
      },
    });
  } catch (error) {
    console.error("DOCX export error:", error);
    return NextResponse.json(
      { error: "Export failed" },
      { status: 500 }
    );
  }
}
