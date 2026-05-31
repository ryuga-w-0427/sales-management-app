import { NextRequest, NextResponse } from "next/server";
import { revertBulkUpdate } from "@/services/bulk-update.service";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const result = await revertBulkUpdate(id);
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? String(e) }, { status: 400 });
  }
}
