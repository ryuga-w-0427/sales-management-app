import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, getEffectiveStoreId } from "@/lib/session";

export async function GET() {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const storeId = getEffectiveStoreId(user);

    // 店舗スタッフ + 増員(storeId=null) を返す
    const staff = await prisma.staff.findMany({
      where: {
        isActive: true,
        OR: [
          storeId ? { storeId } : {},
          { storeId: null },
        ],
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, kana: true, role: true, sortOrder: true, storeId: true },
    });

    return NextResponse.json(staff);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await req.json();
    const storeId = body.storeId ?? getEffectiveStoreId(user);

    const staff = await prisma.staff.upsert({
      where: {
        name_storeId: { name: body.name, storeId: storeId ?? null },
      },
      update: { kana: body.kana, role: body.role, isActive: body.isActive, sortOrder: body.sortOrder },
      create: {
        name: body.name,
        kana: body.kana,
        role: body.role ?? "staff",
        sortOrder: body.sortOrder ?? 0,
        storeId,
      },
    });
    return NextResponse.json(staff, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
