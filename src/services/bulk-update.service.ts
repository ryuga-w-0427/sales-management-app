import { prisma } from "@/lib/prisma";
import type { BulkUpdateCondition, BulkUpdateValue } from "@/lib/validations";
import { Prisma } from "@prisma/client";

function buildWhere(condition: BulkUpdateCondition): Prisma.AchievementWhereInput {
  const { year, month, carrierId, contractTypeId, planId, deviceId, registerStaffId, recordType } = condition;

  const start = new Date(year, month - 1, 1);
  const end = new Date(year, month, 1);

  const where: Prisma.AchievementWhereInput = {
    date: { gte: start, lt: end },
  };

  if (carrierId) where.carrierId = carrierId;
  if (contractTypeId) where.contractTypeId = contractTypeId;
  if (planId) where.planId = planId;
  if (deviceId) where.deviceId = deviceId;
  if (registerStaffId) where.registerStaffId = registerStaffId;
  if (recordType) where.recordType = recordType;

  return where;
}

export async function previewBulkUpdate(condition: BulkUpdateCondition) {
  const where = buildWhere(condition);
  const count = await prisma.achievement.count({ where });
  const samples = await prisma.achievement.findMany({
    where,
    include: {
      carrier: true, contractType: true, plan: true, device: true, registerStaff: true,
    },
    take: 5,
    orderBy: { date: "asc" },
  });
  return { count, samples };
}

export async function executeBulkUpdate(
  title: string,
  condition: BulkUpdateCondition,
  values: BulkUpdateValue
) {
  const where = buildWhere(condition);

  // スナップショット保存（取り消し用）
  const snapshot = await prisma.achievement.findMany({
    where,
    orderBy: { id: "asc" },
  });

  if (snapshot.length === 0) {
    throw new Error("対象件数が0件のため実行できません");
  }

  const updateData: Prisma.AchievementUncheckedUpdateManyInput = {};
  if (values.planId !== undefined) updateData.planId = values.planId;
  if (values.deviceId !== undefined) updateData.deviceId = values.deviceId;
  if (values.contractTypeId !== undefined) updateData.contractTypeId = values.contractTypeId;
  if (values.carrierId !== undefined) updateData.carrierId = values.carrierId;
  if (values.warrantyId !== undefined) updateData.warrantyId = values.warrantyId;
  if (values.allianceProductId !== undefined) updateData.allianceProductId = values.allianceProductId;

  const result = await prisma.achievement.updateMany({ where, data: updateData });

  const history = await prisma.bulkUpdateHistory.create({
    data: {
      title,
      conditionJson: JSON.stringify(condition),
      updateJson: JSON.stringify(values),
      affectedCount: result.count,
      snapshotJson: JSON.stringify(snapshot),
    },
  });

  return { affectedCount: result.count, historyId: history.id };
}

export async function revertBulkUpdate(historyId: string) {
  const history = await prisma.bulkUpdateHistory.findUnique({ where: { id: historyId } });
  if (!history) throw new Error("履歴が見つかりません");
  if (history.isReverted) throw new Error("すでに取り消し済みです");
  if (!history.snapshotJson) throw new Error("スナップショットがないため取り消しできません");

  const snapshot = JSON.parse(history.snapshotJson) as {
    id: string;
    planId: string | null;
    deviceId: string | null;
    contractTypeId: string | null;
    carrierId: string | null;
    warrantyId: string | null;
    allianceProductId: string | null;
  }[];

  for (const record of snapshot) {
    await prisma.achievement.update({
      where: { id: record.id },
      data: {
        planId: record.planId,
        deviceId: record.deviceId,
        contractTypeId: record.contractTypeId,
        carrierId: record.carrierId,
        warrantyId: record.warrantyId,
        allianceProductId: record.allianceProductId,
      },
    });
  }

  await prisma.bulkUpdateHistory.update({
    where: { id: historyId },
    data: { isReverted: true, revertedAt: new Date() },
  });

  return { revertedCount: snapshot.length };
}

export async function listBulkUpdateHistories() {
  return prisma.bulkUpdateHistory.findMany({
    orderBy: { executedAt: "desc" },
    take: 50,
  });
}
