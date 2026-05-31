import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code) return NextResponse.json({ error: "code is required" }, { status: 400 });

  const store = await prisma.store.findUnique({
    where: { code },
    select: { id: true, name: true, code: true, isActive: true },
  });

  if (!store || !store.isActive) {
    return NextResponse.json({ error: "店舗が見つかりません" }, { status: 404 });
  }

  return NextResponse.json({ id: store.id, name: store.name, code: store.code });
}
