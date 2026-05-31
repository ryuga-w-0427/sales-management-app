import { NextRequest, NextResponse } from "next/server";
import { bulkUpdateConditionSchema, bulkUpdateValueSchema } from "@/lib/validations";
import {
  previewBulkUpdate,
  executeBulkUpdate,
  listBulkUpdateHistories,
} from "@/services/bulk-update.service";

export async function GET() {
  try {
    return NextResponse.json(await listBulkUpdateHistories());
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { action, title, condition, values } = body;

    const parsedCondition = bulkUpdateConditionSchema.safeParse(condition);
    if (!parsedCondition.success) {
      return NextResponse.json({ error: parsedCondition.error.flatten() }, { status: 400 });
    }

    if (action === "preview") {
      return NextResponse.json(await previewBulkUpdate(parsedCondition.data));
    }

    if (action === "execute") {
      const parsedValues = bulkUpdateValueSchema.safeParse(values);
      if (!parsedValues.success) {
        return NextResponse.json({ error: parsedValues.error.flatten() }, { status: 400 });
      }
      const result = await executeBulkUpdate(title ?? "一括更新", parsedCondition.data, parsedValues.data);
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message ?? String(e) }, { status: 500 });
  }
}
