import { NextRequest, NextResponse } from "next/server";
import { achievementSchema } from "@/lib/validations";
import { listAchievements, createAchievement } from "@/services/achievement.service";
import { getAuthUser, getEffectiveStoreId } from "@/lib/session";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = req.nextUrl;
    const storeId = getEffectiveStoreId(user);

    const filter = {
      year: searchParams.get("year") ? Number(searchParams.get("year")) : undefined,
      month: searchParams.get("month") ? Number(searchParams.get("month")) : undefined,
      date: searchParams.get("date") ?? undefined,
      carrierId: searchParams.get("carrierId") ?? undefined,
      contractTypeId: searchParams.get("contractTypeId") ?? undefined,
      registerStaffId: searchParams.get("registerStaffId") ?? undefined,
      recordType: (searchParams.get("recordType") as any) ?? undefined,
      page: searchParams.get("page") ? Number(searchParams.get("page")) : 1,
      pageSize: searchParams.get("pageSize") ? Number(searchParams.get("pageSize")) : 50,
      storeId: storeId ?? undefined,
    };
    const result = await listAchievements(filter);
    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const storeId = getEffectiveStoreId(user);
    const body = await req.json();
    const parsed = achievementSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
    }
    const record = await createAchievement({
      ...parsed.data,
      storeId: storeId ?? undefined,
      userId: user.userId,
    });
    return NextResponse.json(record, { status: 201 });
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}
