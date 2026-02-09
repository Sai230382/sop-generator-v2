import { NextRequest, NextResponse } from "next/server";
import { store } from "@/lib/local-store";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sopId: string }> }
) {
  const { sopId } = await params;

  const { data: diagrams } = store
    .from("diagrams")
    .select("*")
    .eq("sop_id", sopId)
    .order("display_order")
    .execute();

  return NextResponse.json(diagrams || []);
}
