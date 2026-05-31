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
    const format = searchParams.get("format") ?? "csv";
    const storeId = getEffectiveStoreId(user);

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    const where: any = { date: { gte: start, lt: end } };
    if (storeId) where.storeId = storeId;

    const achievements = await prisma.achievement.findMany({
      where,
      include: {
        carrier: true, device: true, paymentMethod: true, contractType: true,
        sourceCarrier: true, plan: true, pontaPass: true, warranty: true,
        allianceProduct: true, allianceContractType: true, swingProduct: true,
        product: true, catchStaff: true, closeStaff: true, registerStaff: true,
      },
      orderBy: [{ date: "asc" }, { createdAt: "asc" }],
    });

    const rows = achievements.map((a) => ({
      日付: a.date.toISOString().slice(0, 10),
      実績タイプ: a.recordType,
      キャリア: a.carrier?.name ?? "",
      機種: a.device?.name ?? "",
      支払い: a.paymentMethod?.name ?? "",
      契約区分: a.contractType?.name ?? "",
      移転元: a.sourceCarrier?.name ?? "",
      プラン: a.plan?.name ?? "",
      Pontaパス: a.pontaPass?.name ?? "",
      保証: a.warranty?.name ?? "",
      アライアンス商材: a.allianceProduct?.name ?? "",
      アライアンス契約区分: a.allianceContractType?.name ?? "",
      スイング商材: a.swingProduct?.name ?? "",
      スイング種別: a.swingType ?? "",
      UP商材: a.product?.name ?? "",
      キャッチ担当: a.catchStaff?.name ?? "",
      クローズ担当: a.closeStaff?.name ?? "",
      登録担当: a.registerStaff?.name ?? "",
      数量: a.quantity,
      ポイント: a.point ?? "",
      メモ: a.memo ?? "",
    }));

    if (format === "csv") {
      const headers = Object.keys(rows[0] ?? {});
      const csv = [
        headers.join(","),
        ...rows.map((r) =>
          headers.map((h) => `"${String((r as any)[h]).replace(/"/g, '""')}"`).join(",")
        ),
      ].join("\n");

      return new NextResponse(
        "﻿" + csv, // BOM for Excel
        {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": `attachment; filename="achievements_${year}${String(month).padStart(2, "0")}.csv"`,
          },
        }
      );
    }

    return NextResponse.json(rows);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
