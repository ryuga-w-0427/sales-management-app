import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signJWT } from "@/lib/auth";
import { requireAuth, COOKIE_NAME } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const currentUser = await requireAuth();
    const { storeId, storePassword, allStores } = await req.json();

    // SUPER_ADMIN / STORE_ADMIN のみ切り替え可能
    if (currentUser.role === "STAFF") {
      return NextResponse.json({ error: "権限がありません" }, { status: 403 });
    }

    // 全店舗表示モード (SUPER_ADMIN のみ)
    if (allStores) {
      if (currentUser.role !== "SUPER_ADMIN") {
        return NextResponse.json({ error: "権限がありません" }, { status: 403 });
      }
      const token = await signJWT({
        ...currentUser,
        activeStoreId: null,
        activeStoreName: null,
      });
      const res = NextResponse.json({ store: null, allStores: true });
      res.cookies.set(COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        maxAge: 60 * 60 * 24 * 7,
        path: "/",
      });
      return res;
    }

    if (!storeId || !storePassword) {
      return NextResponse.json({ error: "店舗IDと店舗パスワードが必要です" }, { status: 400 });
    }

    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store || !store.isActive) {
      return NextResponse.json({ error: "店舗が見つかりません" }, { status: 404 });
    }

    const validPassword = await bcrypt.compare(storePassword, store.passwordHash);
    if (!validPassword) {
      return NextResponse.json({ error: "店舗パスワードが正しくありません" }, { status: 401 });
    }

    // STORE_ADMIN は自分が管理する店舗のみ
    if (currentUser.role === "STORE_ADMIN") {
      const managed = await prisma.userManagedStore.findUnique({
        where: { userId_storeId: { userId: currentUser.userId, storeId } },
      });
      if (!managed) {
        return NextResponse.json({ error: "この店舗へのアクセス権限がありません" }, { status: 403 });
      }
    }

    const token = await signJWT({
      ...currentUser,
      activeStoreId: store.id,
      activeStoreName: store.name,
    });

    const res = NextResponse.json({
      store: { id: store.id, name: store.name, code: store.code },
    });

    res.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 7,
      path: "/",
    });

    return res;
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
