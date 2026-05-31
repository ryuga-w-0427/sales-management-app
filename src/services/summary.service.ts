import { prisma } from "@/lib/prisma";
import { isDeviceSalesTarget } from "@/lib/aggregation";

function carrierKey(carrier: { code: string | null; name: string } | null): string {
  if (!carrier) return "";
  return (carrier.code ?? carrier.name).toLowerCase();
}

const TOTAL_CONTRACT_TYPES = ["新規", "U18O60新規", "MNP", "番号移行", "機種変更"];

export async function getMonthlySummary(year: number, month: number, storeId?: string | null) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const where: any = { date: { gte: start, lt: end } };
  if (storeId) where.storeId = storeId;

  const achievements = await prisma.achievement.findMany({
    where,
    include: {
      carrier: true,
      contractType: true,
      allianceProduct: true,
      product: true,
      warranty: true,
      pontaPass: true,
      swingProduct: true,
    },
  });

  const summary: Record<string, number> = {};

  for (const a of achievements) {
    const qty = a.quantity ?? 1;
    const cKey = carrierKey(a.carrier);
    const ctName = a.contractType?.name ?? "";

    if (a.recordType === "MOBILE" && cKey) {
      const key = `${cKey}_${ctName}`;
      summary[key] = (summary[key] ?? 0) + qty;

      if (TOTAL_CONTRACT_TYPES.includes(ctName)) {
        const totalKey = `${cKey}_総販`;
        summary[totalKey] = (summary[totalKey] ?? 0) + qty;
      }
    }

    if (a.recordType === "ALLIANCE" && a.allianceProduct) {
      const key = `alliance_${a.allianceProduct.name}`;
      summary[key] = (summary[key] ?? 0) + qty;
    }

    if (a.recordType === "PRODUCT" && a.product) {
      const key = `product_${a.product.name}`;
      summary[key] = (summary[key] ?? 0) + qty;
    }

    if (a.warranty) {
      const key = `warranty_${a.warranty.name}`;
      summary[key] = (summary[key] ?? 0) + qty;
    }
    if (a.pontaPass?.name === "加入") {
      summary["ponta_加入"] = (summary["ponta_加入"] ?? 0) + qty;
    }
    if (a.swingProduct) {
      const key = `swing_${a.swingProduct.name}`;
      summary[key] = (summary[key] ?? 0) + qty;
    }
  }

  summary["端末販売数"] = achievements.reduce((sum, a) => {
    return isDeviceSalesTarget(a) ? sum + (a.quantity ?? 1) : sum;
  }, 0);

  summary["total_point"] = achievements.reduce((sum, a) => sum + (a.point ?? 0), 0);

  return summary;
}

export async function getStaffSummary(year: number, month: number, storeId?: string | null) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const where: any = { date: { gte: start, lt: end } };
  if (storeId) where.storeId = storeId;

  const achievements = await prisma.achievement.findMany({
    where,
    include: {
      carrier: true,
      contractType: true,
      registerStaff: true,
    },
  });

  const staffMap: Record<
    string,
    { staffId: string; staffName: string; counts: Record<string, number>; total: number; point: number }
  > = {};

  for (const a of achievements) {
    const staffId = a.registerStaffId;
    const staffName = a.registerStaff?.name ?? "不明";
    if (!staffId) continue;

    if (!staffMap[staffId]) {
      staffMap[staffId] = { staffId, staffName, counts: {}, total: 0, point: 0 };
    }

    const entry = staffMap[staffId];
    const qty = a.quantity ?? 1;
    const cKey = carrierKey(a.carrier);
    const ctName = a.contractType?.name ?? "";

    if (a.recordType === "MOBILE" && cKey) {
      const key = `${cKey}_${ctName}`;
      entry.counts[key] = (entry.counts[key] ?? 0) + qty;

      if (TOTAL_CONTRACT_TYPES.includes(ctName)) {
        entry.total += qty;
        const totalKey = `${cKey}_総販`;
        entry.counts[totalKey] = (entry.counts[totalKey] ?? 0) + qty;
      }
    }
    entry.point += a.point ?? 0;
  }

  return Object.values(staffMap).sort((a, b) => b.total - a.total);
}

export async function getDailySummary(year: number, month: number, storeId?: string | null) {
  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const where: any = { date: { gte: start, lt: end } };
  if (storeId) where.storeId = storeId;

  const achievements = await prisma.achievement.findMany({
    where,
    include: { carrier: true, contractType: true },
    orderBy: { date: "asc" },
  });

  const dailyMap: Record<string, Record<string, number>> = {};
  const daysInMonth = new Date(year, month, 0).getDate();

  for (let d = 1; d <= daysInMonth; d++) {
    const key = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    dailyMap[key] = { total: 0 };
  }

  for (const a of achievements) {
    const dateKey = a.date.toISOString().slice(0, 10);
    if (!dailyMap[dateKey]) dailyMap[dateKey] = { total: 0 };

    const qty = a.quantity ?? 1;
    const cKey = carrierKey(a.carrier);
    const ctName = a.contractType?.name ?? "";

    if (a.recordType === "MOBILE" && cKey) {
      const key = `${cKey}_${ctName}`;
      dailyMap[dateKey][key] = (dailyMap[dateKey][key] ?? 0) + qty;

      if (TOTAL_CONTRACT_TYPES.includes(ctName)) {
        dailyMap[dateKey].total += qty;
      }
    }

    if (a.recordType === "ALLIANCE") {
      dailyMap[dateKey]["alliance"] = (dailyMap[dateKey]["alliance"] ?? 0) + qty;
      dailyMap[dateKey].total += qty;
    }

    if (a.recordType === "PRODUCT") {
      dailyMap[dateKey]["product"] = (dailyMap[dateKey]["product"] ?? 0) + qty;
    }
  }

  return Object.entries(dailyMap)
    .map(([date, data]) => ({ date, ...data }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export async function getTargets(year: number, month: number, storeId?: string | null) {
  return prisma.monthlyTarget.findMany({
    where: { year, month, storeId: storeId ?? null },
  });
}
