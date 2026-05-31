import { NextRequest, NextResponse } from "next/server";
import { getDailySummary } from "@/services/summary.service";
import { getAuthUser, getEffectiveStoreId } from "@/lib/session";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const year = Number(searchParams.get("year") ?? new Date().getFullYear());
    const month = Number(searchParams.get("month") ?? new Date().getMonth() + 1);
    const storeId = getEffectiveStoreId(user);

    return NextResponse.json(await getDailySummary(year, month, storeId));
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
