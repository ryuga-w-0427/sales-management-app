import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth, isStoreAdmin, isSuperAdmin, getEffectiveStoreId } from "@/lib/session";

export async function GET() {
  try {
    const user = await requireAuth();
    if (!isStoreAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const storeId = getEffectiveStoreId(user);
    const users = await prisma.user.findMany({
      where: storeId ? { OR: [{ storeId }, { role: "SUPER_ADMIN" }] } : undefined,
      orderBy: { name: "asc" },
      select: {
        id: true, name: true, email: true, role: true, isActive: true,
        storeId: true, store: { select: { id: true, name: true, code: true } },
        createdAt: true,
      },
    });
    return NextResponse.json(users);
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    if (!isStoreAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { name, email, role, storeId } = await req.json();
    if (!name) {
      return NextResponse.json({ error: "氏名は必須です" }, { status: 400 });
    }
    // SUPER_ADMIN だけが SUPER_ADMIN ユーザーを作成できる
    if (role === "SUPER_ADMIN" && !isSuperAdmin(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const effectiveStoreId = storeId ?? getEffectiveStoreId(user);

    // 初期パスワード = 店舗コード
    let passwordHash: string;
    if (effectiveStoreId) {
      const store = await prisma.store.findUnique({ where: { id: effectiveStoreId } });
      if (!store) return NextResponse.json({ error: "店舗が見つかりません" }, { status: 400 });
      passwordHash = await bcrypt.hash(store.code, 12);
    } else {
      passwordHash = await bcrypt.hash("changeme123", 12);
    }

    const newUser = await prisma.user.create({
      data: {
        name,
        email: email || null,
        passwordHash,
        role: role ?? "STAFF",
        storeId: effectiveStoreId,
        mustChangePassword: true,
      },
      select: {
        id: true, name: true, email: true, role: true, isActive: true,
        storeId: true, createdAt: true,
      },
    });
    return NextResponse.json(newUser, { status: 201 });
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
