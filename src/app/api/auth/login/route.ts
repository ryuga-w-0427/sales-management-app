import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signJWT } from "@/lib/auth";
import { COOKIE_NAME } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const { name, password, storeCode } = await req.json();

    if (!name || !password || !storeCode) {
      return NextResponse.json({ error: "必須項目が不足しています" }, { status: 400 });
    }

    // 店舗を確認
    const store = await prisma.store.findUnique({ where: { code: storeCode } });
    if (!store || !store.isActive) {
      return NextResponse.json({ error: "店舗コードが正しくありません" }, { status: 401 });
    }

    // ユーザーを検索 (所属店舗 or SUPER_ADMIN)
    const user = await prisma.user.findFirst({
      where: {
        name,
        isActive: true,
        OR: [
          { storeId: store.id },
          { role: "SUPER_ADMIN" },
        ],
      },
    });

    if (!user) {
      return NextResponse.json({ error: "ユーザー名またはパスワードが違います" }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "ユーザー名またはパスワードが違います" }, { status: 401 });
    }

    // SUPER_ADMIN は activeStore = 入力した店舗
    const activeStoreId = store.id;
    const activeStoreName = store.name;

    const token = await signJWT({
      userId: user.id,
      name: user.name,
      role: user.role,
      storeId: user.storeId,
      storeName: user.storeId ? store.name : null,
      activeStoreId,
      activeStoreName,
      mustChangePassword: user.mustChangePassword ?? false,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        role: user.role,
        storeId: user.storeId,
        activeStoreId,
        activeStoreName,
      },
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return res;
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
