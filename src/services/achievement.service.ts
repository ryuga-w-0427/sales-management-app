import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import type { AchievementInput } from "@/lib/validations";

const achievementInclude = {
  carrier: true,
  device: true,
  paymentMethod: true,
  contractType: true,
  sourceCarrier: true,
  plan: true,
  pontaPass: true,
  warranty: true,
  allianceProduct: true,
  allianceContractType: true,
  swingProduct: true,
  product: true,
  catchStaff: true,
  closeStaff: true,
  registerStaff: true,
} satisfies Prisma.AchievementInclude;

export interface AchievementFilter {
  year?: number;
  month?: number;
  date?: string;
  carrierId?: string;
  contractTypeId?: string;
  registerStaffId?: string;
  recordType?: string;
  page?: number;
  pageSize?: number;
  storeId?: string;
}

export async function listAchievements(filter: AchievementFilter = {}) {
  const {
    year, month, date, carrierId, contractTypeId,
    registerStaffId, recordType, storeId,
    page = 1, pageSize = 50,
  } = filter;

  const where: Prisma.AchievementWhereInput = {};

  if (date) {
    const d = new Date(date);
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1);
    where.date = { gte: start, lt: end };
  } else if (year && month) {
    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 1);
    where.date = { gte: start, lt: end };
  } else if (year) {
    const start = new Date(year, 0, 1);
    const end = new Date(year + 1, 0, 1);
    where.date = { gte: start, lt: end };
  }

  if (carrierId) where.carrierId = carrierId;
  if (contractTypeId) where.contractTypeId = contractTypeId;
  if (registerStaffId) where.registerStaffId = registerStaffId;
  if (recordType) where.recordType = recordType;
  if (storeId) where.storeId = storeId;

  const [total, items] = await Promise.all([
    prisma.achievement.count({ where }),
    prisma.achievement.findMany({
      where,
      include: achievementInclude,
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function getAchievement(id: string) {
  return prisma.achievement.findUnique({ where: { id }, include: achievementInclude });
}

export async function createAchievement(data: AchievementInput & { storeId?: string; userId?: string }) {
  const record = await prisma.achievement.create({
    data: {
      date: new Date(data.date),
      recordType: data.recordType,
      storeId: data.storeId || null,
      userId: data.userId || null,
      carrierId: data.carrierId || null,
      deviceId: data.deviceId || null,
      paymentMethodId: data.paymentMethodId || null,
      contractTypeId: data.contractTypeId || null,
      sourceCarrierId: data.sourceCarrierId || null,
      planId: data.planId || null,
      pontaPassId: data.pontaPassId || null,
      warrantyId: data.warrantyId || null,
      allianceProductId: data.allianceProductId || null,
      allianceContractTypeId: data.allianceContractTypeId || null,
      swingProductId: data.swingProductId || null,
      swingType: data.swingType || null,
      productId: data.productId || null,
      catchStaffId: data.catchStaffId || null,
      closeStaffId: data.closeStaffId || null,
      registerStaffId: data.registerStaffId || null,
      quantity: data.quantity ?? 1,
      point: data.point ?? null,
      memo: data.memo || null,
    },
    include: achievementInclude,
  });

  await prisma.changeLog.create({
    data: {
      actionType: "CREATE",
      targetTable: "achievements",
      targetId: record.id,
      afterJson: JSON.stringify(record),
    },
  });

  return record;
}

export async function updateAchievement(id: string, data: AchievementInput) {
  const before = await prisma.achievement.findUnique({ where: { id } });

  const record = await prisma.achievement.update({
    where: { id },
    data: {
      date: new Date(data.date),
      recordType: data.recordType,
      carrierId: data.carrierId || null,
      deviceId: data.deviceId || null,
      paymentMethodId: data.paymentMethodId || null,
      contractTypeId: data.contractTypeId || null,
      sourceCarrierId: data.sourceCarrierId || null,
      planId: data.planId || null,
      pontaPassId: data.pontaPassId || null,
      warrantyId: data.warrantyId || null,
      allianceProductId: data.allianceProductId || null,
      allianceContractTypeId: data.allianceContractTypeId || null,
      swingProductId: data.swingProductId || null,
      swingType: data.swingType || null,
      productId: data.productId || null,
      catchStaffId: data.catchStaffId || null,
      closeStaffId: data.closeStaffId || null,
      registerStaffId: data.registerStaffId || null,
      quantity: data.quantity ?? 1,
      point: data.point ?? null,
      memo: data.memo || null,
    },
    include: achievementInclude,
  });

  await prisma.changeLog.create({
    data: {
      actionType: "UPDATE",
      targetTable: "achievements",
      targetId: id,
      beforeJson: JSON.stringify(before),
      afterJson: JSON.stringify(record),
    },
  });

  return record;
}

export async function deleteAchievement(id: string) {
  const before = await prisma.achievement.findUnique({ where: { id } });
  await prisma.achievement.delete({ where: { id } });
  await prisma.changeLog.create({
    data: {
      actionType: "DELETE",
      targetTable: "achievements",
      targetId: id,
      beforeJson: JSON.stringify(before),
    },
  });
}
