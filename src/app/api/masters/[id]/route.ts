import { NextRequest, NextResponse } from "next/server";
import { masterItemSchema } from "@/lib/validations";
import {
  getMasterItem,
  updateMasterItem,
  deleteMasterItem,
  toggleMasterItem,
  toggleMasterItemDeviceSales,
} from "@/services/master.service";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const item = await getMasterItem(id);
    if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(item);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await req.json();

    if ("isActive" in body && Object.keys(body).length === 1) {
      return NextResponse.json(await toggleMasterItem(id, body.isActive));
    }
    if ("countsAsDeviceSales" in body && Object.keys(body).length === 1) {
      return NextResponse.json(await toggleMasterItemDeviceSales(id, body.countsAsDeviceSales));
    }

    const parsed = masterItemSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    return NextResponse.json(await updateMasterItem(id, parsed.data));
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await deleteMasterItem(id);
    return NextResponse.json({ success: true });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? String(e) }, { status: 400 });
  }
}
