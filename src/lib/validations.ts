import { z } from "zod";

export const achievementSchema = z.object({
  date: z.string().min(1, "日付は必須です"),
  recordType: z.enum(["MOBILE", "ALLIANCE", "PRODUCT"]),
  carrierId: z.string().optional().nullable(),
  deviceId: z.string().optional().nullable(),
  paymentMethodId: z.string().optional().nullable(),
  contractTypeId: z.string().optional().nullable(),
  sourceCarrierId: z.string().optional().nullable(),
  planId: z.string().optional().nullable(),
  pontaPassId: z.string().optional().nullable(),
  warrantyId: z.string().optional().nullable(),
  allianceProductId: z.string().optional().nullable(),
  allianceContractTypeId: z.string().optional().nullable(),
  swingProductId: z.string().optional().nullable(),
  swingType: z.string().optional().nullable(),
  productId: z.string().optional().nullable(),
  catchStaffId: z.string().optional().nullable(),
  closeStaffId: z.string().optional().nullable(),
  registerStaffId: z.string().optional().nullable(),
  quantity: z.number().int().min(1).default(1),
  point: z.number().min(0).optional().nullable(),
  memo: z.string().optional().nullable(),
}).refine((data) => {
  if (data.recordType === "MOBILE" && !data.carrierId) return false;
  if (data.recordType === "ALLIANCE" && !data.allianceProductId) return false;
  if (data.recordType === "PRODUCT" && !data.productId) return false;
  return true;
}, { message: "必須項目を入力してください" });

export const masterItemSchema = z.object({
  name: z.string().min(1, "名称は必須です"),
  code: z.string().optional().nullable(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  metadata: z.string().optional().nullable(),
  countsAsDeviceSales: z.boolean().optional(),
});

export const bulkUpdateConditionSchema = z.object({
  year: z.number().int().min(2020).max(2099),
  month: z.number().int().min(1).max(12),
  carrierId: z.string().optional(),
  contractTypeId: z.string().optional(),
  planId: z.string().optional(),
  deviceId: z.string().optional(),
  registerStaffId: z.string().optional(),
  recordType: z.enum(["MOBILE", "ALLIANCE", "PRODUCT"]).optional(),
});

export const bulkUpdateValueSchema = z.object({
  planId: z.string().optional(),
  deviceId: z.string().optional(),
  contractTypeId: z.string().optional(),
  carrierId: z.string().optional(),
  warrantyId: z.string().optional(),
  allianceProductId: z.string().optional(),
});

export type AchievementInput = z.infer<typeof achievementSchema>;
export type MasterItemInput = z.infer<typeof masterItemSchema>;
export type BulkUpdateCondition = z.infer<typeof bulkUpdateConditionSchema>;
export type BulkUpdateValue = z.infer<typeof bulkUpdateValueSchema>;
