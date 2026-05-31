import { NextRequest, NextResponse } from "next/server";
import { mergeMasterItems } from "@/services/master.service";

export async function POST(req: NextRequest) {
  try {
    const { sourceId, targetId } = await req.json();
    if (!sourceId || !targetId) {
      return NextResponse.json({ error: "sourceId and targetId are required" }, { status: 400 });
    }
    const result = await mergeMasterItems(sourceId, targetId);
    return NextResponse.json(result);
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? String(e) }, { status: 400 });
  }
}
