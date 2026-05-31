import { NextRequest, NextResponse } from "next/server";
import { getMonthlySummary } from "@/services/summary.service";
import { getAuthUser, getEffectiveStoreId } from "@/lib/session";

/**
 * 比較API: 2期間の集計値を返す
 * ?baseYear=2026&baseMonth=5&compareType=prev_month|prev_year
 */
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const baseYear = Number(searchParams.get("baseYear") ?? new Date().getFullYear());
    const baseMonth = Number(searchParams.get("baseMonth") ?? new Date().getMonth() + 1);
    const compareType = searchParams.get("compareType") ?? "prev_month";
    const storeId = getEffectiveStoreId(user);

    let compareYear = baseYear;
    let compareMonth = baseMonth;

    if (compareType === "prev_month") {
      if (baseMonth === 1) {
        compareYear = baseYear - 1;
        compareMonth = 12;
      } else {
        compareMonth = baseMonth - 1;
      }
    } else if (compareType === "prev_year") {
      compareYear = baseYear - 1;
    } else if (compareType === "prev_week") {
      // 前週: 同月を使いつつ、前週のデータを個別に返す
      // ここでは先月比と同様に前月を返す (週次は別途日別データで対応)
      if (baseMonth === 1) {
        compareYear = baseYear - 1;
        compareMonth = 12;
      } else {
        compareMonth = baseMonth - 1;
      }
    }

    const [baseSummary, compareSummary] = await Promise.all([
      getMonthlySummary(baseYear, baseMonth, storeId),
      getMonthlySummary(compareYear, compareMonth, storeId),
    ]);

    return NextResponse.json({
      base: { year: baseYear, month: baseMonth, summary: baseSummary },
      compare: { year: compareYear, month: compareMonth, summary: compareSummary },
      compareType,
    });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
