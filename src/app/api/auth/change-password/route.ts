import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth, COOKIE_NAME } from "@/lib/session";
import { signJWT } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const currentUser = await requireAuth();
    const { currentPassword, newPassword } = await req.json();

    if (!currentPassword || !newPassword) {
      return NextResponse.json({ error: "必須項目が不足しています" }, { status: 400 });
    }
    if (newPassword.length < 6) {
      return NextResponse.json({ error: "パスワードは6文字以上で入力してください" }, { status: 400 });
    }

    const dbUser = await prisma.user.findUnique({ where: { id: currentUser.userId } });
    if (!dbUser) return NextResponse.json({ error: "ユーザーが見つかりません" }, { status: 404 });

    const valid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!valid) return NextResponse.json({ error: "現在のパスワードが正しくありません" }, { status: 400 });

    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({
      where: { id: currentUser.userId },
      data: { passwordHash, mustChangePassword: false },
    });

    // mustChangePassword=false で JWT を再発行してクッキーを更新
    const newToken = await signJWT({
      ...currentUser,
      mustChangePassword: false,
    });

    const res = NextResponse.json({ success: true });
    res.cookies.set(COOKIE_NAME, newToken, {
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
