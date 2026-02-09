import { NextRequest, NextResponse } from "next/server";
import { store, LOCAL_USER } from "@/lib/local-store";
import { regenerateSection } from "@/lib/ai/sop-generator";
import type { SOPSection } from "@/types";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sopId: string }> }
) {
  const { sopId } = await params;

  const { data: sop } = store
    .from("sops")
    .select("*")
    .eq("id", sopId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (!sop) {
    return NextResponse.json({ error: "SOP not found" }, { status: 404 });
  }

  return NextResponse.json(sop);
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ sopId: string }> }
) {
  const { sopId } = await params;
  const body = await request.json();

  // Handle section regeneration
  if (body._action === "regenerate_section" && body.section_id) {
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
      const sections = sop.sections as SOPSection[];
      const updatedSection = await regenerateSection(
        sections,
        body.section_id,
        body.instructions || ""
      );

      const updatedSections = sections.map((s) =>
        s.id === updatedSection.id ? updatedSection : s
      );

      const { data: updated } = store
        .from("sops")
        .update({ sections: updatedSections })
        .eq("id", sopId)
        .single();

      // Create revision
      store.from("sop_revisions").insert({
        sop_id: sopId,
        version: ((parseFloat(sop.version as string) || 1.0) + 0.1).toFixed(1),
        changed_by: LOCAL_USER.id,
        change_summary: `Regenerated section: ${updatedSection.title}`,
        sections_snapshot: updatedSections,
      });

      return NextResponse.json(updated);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Regeneration failed" },
        { status: 500 }
      );
    }
  }

  // Regular update
  // Remove internal action fields before updating
  const { _action, ...updateData } = body;

  const { data: updated } = store
    .from("sops")
    .update(updateData)
    .eq("id", sopId)
    .eq("user_id", LOCAL_USER.id)
    .single();

  if (!updated) {
    return NextResponse.json({ error: "SOP not found" }, { status: 404 });
  }

  return NextResponse.json(updated);
}
