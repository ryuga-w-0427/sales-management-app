import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthUser } from "@/lib/session";
import { isDeviceSalesTarget } from "@/lib/aggregation";

function carrierKey(carrier: { code: string | null; name: string } | null): string {
  if (!carrier) return "";
  return (carrier.code ?? carrier.name).toLowerCase();
}

const TOTAL_CONTRACT_TYPES = ["新規", "U18O60新規", "MNP", "番号移行", "機種変更"];

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (user.role !== "SUPER_ADMIN" && user.role !== "STORE_ADMIN") {
      return NextResponse.json({ error: "権限がありません" }, { status: 403 });
    }

    const { searchParams } = req.nextUrl;
    const year = Number(searchParams.get("year") ?? new Date().getFullYear());
    const month = Number(searchParams.get("month") ?? new Date().getMonth() + 1);

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);

    // 全店舗取得
    const stores = await prisma.store.findMany({
      where: { isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, code: true },
    });

    // 全実績取得
    const achievements = await prisma.achievement.findMany({
      where: { date: { gte: start, lt: end } },
      include: {
        carrier: true,
        contractType: true,
        allianceProduct: true,
        product: true,
        store: { select: { id: true, name: true, code: true } },
      },
    });

    // 店舗別集計
    const storeMap: Record<string, {
      storeId: string;
      storeName: string;
      storeCode: string;
      summary: Record<string, number>;
    }> = {};

    for (const s of stores) {
      storeMap[s.id] = {
        storeId: s.id,
        storeName: s.name,
        storeCode: s.code,
        summary: {},
      };
    }

    const totalSummary: Record<string, number> = {};

    for (const a of achievements) {
      const sid = a.storeId;
      if (!sid || !storeMap[sid]) continue;

      const entry = storeMap[sid].summary;
      const qty = a.quantity ?? 1;
      const cKey = carrierKey(a.carrier);
      const ctName = a.contractType?.name ?? "";

      const addTo = (map: Record<string, number>, key: string, v: number) => {
        map[key] = (map[key] ?? 0) + v;
      };

      if (a.recordType === "MOBILE" && cKey) {
        const key = `${cKey}_${ctName}`;
        addTo(entry, key, qty);
        addTo(totalSummary, key, qty);

        if (TOTAL_CONTRACT_TYPES.includes(ctName)) {
          addTo(entry, `${cKey}_総販`, qty);
          addTo(totalSummary, `${cKey}_総販`, qty);
          addTo(entry, "total", qty);
          addTo(totalSummary, "total", qty);
        }
      }

      if (a.recordType === "ALLIANCE" && a.allianceProduct) {
        const key = `alliance_${a.allianceProduct.name}`;
        addTo(entry, key, qty);
        addTo(totalSummary, key, qty);
        addTo(entry, "alliance_total", qty);
        addTo(totalSummary, "alliance_total", qty);
      }

      if (a.recordType === "PRODUCT" && a.product) {
        const key = `product_${a.product.name}`;
        addTo(entry, key, qty);
        addTo(totalSummary, key, qty);
      }

      if (isDeviceSalesTarget(a)) {
        addTo(entry, "端末販売数", qty);
        addTo(totalSummary, "端末販売数", qty);
      }

      addTo(entry, "total_point", a.point ?? 0);
      addTo(totalSummary, "total_point", a.point ?? 0);
    }

    return NextResponse.json({
      stores: Object.values(storeMap),
      total: totalSummary,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
