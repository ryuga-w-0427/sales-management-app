import { prisma } from "@/lib/prisma";
import type { MasterItemInput } from "@/lib/validations";

export async function listCategories() {
  return prisma.masterCategory.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function listItemsByCategory(categoryCode: string) {
  return prisma.masterItem.findMany({
    where: { category: { code: categoryCode } },
    orderBy: { sortOrder: "asc" },
  });
}

export async function listActiveItemsByCategory(categoryCode: string) {
  return prisma.masterItem.findMany({
    where: { category: { code: categoryCode }, isActive: true },
    orderBy: { sortOrder: "asc" },
  });
}

export async function getAllMasterItems() {
  return prisma.masterItem.findMany({
    include: { category: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { sortOrder: "asc" }],
  });
}

export async function getMasterItem(id: string) {
  return prisma.masterItem.findUnique({ where: { id }, include: { category: true } });
}

export async function createMasterItem(categoryId: string, data: MasterItemInput) {
  const item = await prisma.masterItem.create({
    data: { categoryId, ...data },
    include: { category: true },
  });
  await prisma.changeLog.create({
    data: {
      actionType: "CREATE",
      targetTable: "master_items",
      targetId: item.id,
      afterJson: JSON.stringify(item),
    },
  });
  return item;
}

export async function updateMasterItem(id: string, data: MasterItemInput) {
  const before = await prisma.masterItem.findUnique({ where: { id } });
  const nameChanged = before && before.name !== data.name;

  // 名称変更時は旧名称を履歴として保存
  let oldNames = JSON.parse(before?.oldNames ?? "[]") as string[];
  if (nameChanged && before) {
    if (!oldNames.includes(before.name)) {
      oldNames = [before.name, ...oldNames].slice(0, 10);
    }
  }

  const item = await prisma.masterItem.update({
    where: { id },
    data: { ...data, oldNames: JSON.stringify(oldNames) },
    include: { category: true },
  });

  await prisma.changeLog.create({
    data: {
      actionType: "UPDATE",
      targetTable: "master_items",
      targetId: id,
      beforeJson: JSON.stringify(before),
      afterJson: JSON.stringify(item),
    },
  });

  return item;
}

export async function deleteMasterItem(id: string) {
  const before = await prisma.masterItem.findUnique({ where: { id } });
  // 実績に使われているか確認
  const usageCount = await prisma.achievement.count({
    where: {
      OR: [
        { carrierId: id }, { deviceId: id }, { paymentMethodId: id },
        { contractTypeId: id }, { sourceCarrierId: id }, { planId: id },
        { pontaPassId: id }, { warrantyId: id }, { allianceProductId: id },
        { allianceContractTypeId: id }, { swingProductId: id }, { productId: id },
      ],
    },
  });
  if (usageCount > 0) {
    throw new Error(`このマスタは${usageCount}件の実績で使用されているため削除できません。無効化してください。`);
  }
  await prisma.masterItem.delete({ where: { id } });
  await prisma.changeLog.create({
    data: {
      actionType: "DELETE",
      targetTable: "master_items",
      targetId: id,
      beforeJson: JSON.stringify(before),
    },
  });
}

export async function toggleMasterItem(id: string, isActive: boolean) {
  return prisma.masterItem.update({ where: { id }, data: { isActive } });
}

export async function toggleMasterItemDeviceSales(id: string, countsAsDeviceSales: boolean) {
  return prisma.masterItem.update({ where: { id }, data: { countsAsDeviceSales } });
}

export async function mergeMasterItems(sourceId: string, targetId: string) {
  const [source, target] = await Promise.all([
    prisma.masterItem.findUnique({ where: { id: sourceId } }),
    prisma.masterItem.findUnique({ where: { id: targetId } }),
  ]);

  if (!source || !target) throw new Error("統合元または統合先が見つかりません");
  if (source.categoryId !== target.categoryId) {
    throw new Error("同じカテゴリ内のマスタのみ統合できます");
  }

  // 実績を統合先に付け替え
  const fields = [
    "carrierId", "deviceId", "paymentMethodId", "contractTypeId",
    "sourceCarrierId", "planId", "pontaPassId", "warrantyId",
    "allianceProductId", "allianceContractTypeId", "swingProductId", "productId",
  ] as const;

  let movedCount = 0;
  for (const field of fields) {
    const result = await prisma.achievement.updateMany({
      where: { [field]: sourceId },
      data: { [field]: targetId },
    });
    movedCount += result.count;
  }

  // 旧名称を統合先の履歴に追加
  const targetOldNames = JSON.parse(target.oldNames ?? "[]") as string[];
  const sourceOldNames = JSON.parse(source.oldNames ?? "[]") as string[];
  const mergedOldNames = [...new Set([...targetOldNames, source.name, ...sourceOldNames])].slice(0, 20);

  await prisma.masterItem.update({
    where: { id: targetId },
    data: { oldNames: JSON.stringify(mergedOldNames) },
  });

  // 統合元を無効化
  await prisma.masterItem.update({ where: { id: sourceId }, data: { isActive: false } });

  // 統合履歴
  await prisma.mergeMasterHistory.create({
    data: {
      sourceItemId: sourceId,
      targetItemId: targetId,
      sourceName: source.name,
      targetName: target.name,
      movedCount,
    },
  });

  return { movedCount, sourceName: source.name, targetName: target.name };
}

export async function updateSortOrders(items: { id: string; sortOrder: number }[]) {
  await Promise.all(
    items.map((item) =>
      prisma.masterItem.update({ where: { id: item.id }, data: { sortOrder: item.sortOrder } })
    )
  );
}

export async function getAllStaff() {
  return prisma.staff.findMany({ orderBy: { sortOrder: "asc" } });
}

export async function getActiveStaff() {
  return prisma.staff.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } });
}

export async function upsertStaff(data: {
  name: string; kana?: string; role?: string; isActive?: boolean; sortOrder?: number; storeId?: string | null;
}) {
  const sid = data.storeId ?? null;
  // Prisma の upsert は nullable unique field に null を使えないため findFirst + create/update で対応
  if (sid === null) {
    const existing = await prisma.staff.findFirst({ where: { name: data.name, storeId: null } });
    if (existing) {
      return prisma.staff.update({ where: { id: existing.id }, data: { kana: data.kana, role: data.role, isActive: data.isActive, sortOrder: data.sortOrder } });
    }
    return prisma.staff.create({ data: { name: data.name, kana: data.kana, role: data.role ?? "staff", sortOrder: data.sortOrder ?? 0, storeId: null } });
  }
  return prisma.staff.upsert({
    where: { name_storeId: { name: data.name, storeId: sid } },
    update: { kana: data.kana, role: data.role, isActive: data.isActive, sortOrder: data.sortOrder },
    create: { name: data.name, kana: data.kana, role: data.role ?? "staff", sortOrder: data.sortOrder ?? 0, storeId: sid },
  });
}

export async function updateStaff(id: string, data: Partial<{
  name: string; kana: string; role: string; isActive: boolean; sortOrder: number;
}>) {
  return prisma.staff.update({ where: { id }, data });
}

export async function deleteStaff(id: string) {
  const usageCount = await prisma.achievement.count({
    where: {
      OR: [{ catchStaffId: id }, { closeStaffId: id }, { registerStaffId: id }],
    },
  });
  if (usageCount > 0) {
    throw new Error(`このスタッフは${usageCount}件の実績で使用されているため削除できません。`);
  }
  return prisma.staff.delete({ where: { id } });
}
