import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth, isSuperAdmin } from "@/lib/session";

export async function GET() {
  try {
    const user = await requireAuth();
    if (!isSuperAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const stores = await prisma.store.findMany({
      orderBy: { code: "asc" },
      select: { id: true, name: true, code: true, isActive: true, createdAt: true },
    });
    return NextResponse.json(stores);
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (!isSuperAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { name, code, password } = await req.json();
    if (!name || !code || !password) {
      return NextResponse.json({ error: "必須項目が不足しています" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const store = await prisma.store.create({
      data: { name, code, passwordHash },
      select: { id: true, name: true, code: true, isActive: true, createdAt: true },
    });
    return NextResponse.json(store, { status: 201 });
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
