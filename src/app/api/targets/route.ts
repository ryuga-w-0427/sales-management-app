import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser, getEffectiveStoreId } from "@/lib/session";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const year = Number(searchParams.get("year") ?? new Date().getFullYear());
    const month = Number(searchParams.get("month") ?? new Date().getMonth() + 1);
    const storeId = getEffectiveStoreId(user);

    return NextResponse.json(
      await prisma.monthlyTarget.findMany({ where: { year, month, storeId: storeId ?? null } })
    );
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const storeId = getEffectiveStoreId(user);
    const body = await req.json();
    const { year, month, categoryCode, targetItemId, targetValue } = body;
    const sid = storeId ?? null;
    const tid = targetItemId ?? "";

    // NULL storeId の場合は upsert で unique key が使えないので findFirst + create/update
    const existing = await prisma.monthlyTarget.findFirst({
      where: { year, month, storeId: sid, categoryCode, targetItemId: tid },
    });

    let target;
    if (existing) {
      target = await prisma.monthlyTarget.update({ where: { id: existing.id }, data: { targetValue } });
    } else {
      target = await prisma.monthlyTarget.create({
        data: { year, month, storeId: sid, categoryCode, targetItemId: tid, targetValue },
      });
    }

    return NextResponse.json(target);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
