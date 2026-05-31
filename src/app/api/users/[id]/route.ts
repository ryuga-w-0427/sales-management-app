import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireAuth, isStoreAdmin, isSuperAdmin } from "@/lib/session";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;
    // 自分自身、または管理者のみ
    if (user.userId !== id && !isStoreAdmin(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const dbUser = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, email: true, role: true, isActive: true,
        storeId: true, store: { select: { id: true, name: true, code: true } },
        createdAt: true,
      },
    });
    if (!dbUser) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(dbUser);
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await params;

    // 自分自身、または管理者のみ
    if (user.userId !== id && !isStoreAdmin(user)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await req.json();
    const data: any = {};
    if (body.name !== undefined) data.name = body.name;
    if (body.email !== undefined) data.email = body.email || null;
    if (body.isActive !== undefined && isStoreAdmin(user)) data.isActive = body.isActive;
    if (body.role !== undefined && isStoreAdmin(user)) {
      if (body.role === "SUPER_ADMIN" && !isSuperAdmin(user)) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
      data.role = body.role;
    }
    if (body.storeId !== undefined && isSuperAdmin(user)) data.storeId = body.storeId;
    if (body.password) {
      if (body.password.length < 6) {
        return NextResponse.json({ error: "パスワードは6文字以上にしてください" }, { status: 400 });
      }
      data.passwordHash = await bcrypt.hash(body.password, 12);
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true, name: true, email: true, role: true, isActive: true,
        storeId: true, createdAt: true,
      },
    });
    return NextResponse.json(updated);
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    if (!isSuperAdmin(user)) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const { id } = await params;
    if (id === user.userId) {
      return NextResponse.json({ error: "自分自身は削除できません" }, { status: 400 });
    }
    await prisma.user.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (e: any) {
    if (e.message === "UNAUTHORIZED") return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
