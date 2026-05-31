import { NextRequest, NextResponse } from "next/server";
import { masterItemSchema } from "@/lib/validations";
import { listCategories, getAllMasterItems, createMasterItem } from "@/services/master.service";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const view = searchParams.get("view");
    if (view === "categories") {
      return NextResponse.json(await listCategories());
    }
    return NextResponse.json(await getAllMasterItems());
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { categoryId, ...rest } = body;
    if (!categoryId) return NextResponse.json({ error: "categoryId is required" }, { status: 400 });
    const parsed = masterItemSchema.safeParse(rest);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    const item = await createMasterItem(categoryId, parsed.data);
    return NextResponse.json(item, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
