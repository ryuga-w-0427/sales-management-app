import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { storeCode, name } = await req.json();

    if (!storeCode || !name) {
      return NextResponse.json({ error: "必須項目が不足しています" }, { status: 400 });
    }

    const store = await prisma.store.findUnique({ where: { code: storeCode } });
    if (!store || !store.isActive) {
      return NextResponse.json({ error: "拠点コードが正しくありません" }, { status: 400 });
    }

    const existing = await prisma.user.findFirst({
      where: { name, storeId: store.id, isActive: true },
    });
    if (existing) {
      return NextResponse.json({ error: "同じ店舗内に同名のユーザーが存在します" }, { status: 409 });
    }

    // 初期パスワード = 拠点コード（bcrypt ハッシュ化）
    const passwordHash = await bcrypt.hash(storeCode, 12);

    const newUser = await prisma.user.create({
      data: {
        name,
        passwordHash,
        role: "STAFF",
        storeId: store.id,
        mustChangePassword: true,
      },
      select: { id: true, name: true, role: true, storeId: true },
    });

    return NextResponse.json(newUser, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
