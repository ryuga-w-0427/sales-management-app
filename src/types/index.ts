import type { Achievement, MasterItem, Staff, MasterCategory, MonthlyTarget } from "@prisma/client";

export type AchievementWithRelations = Achievement & {
  carrier?: MasterItem | null;
  device?: MasterItem | null;
  paymentMethod?: MasterItem | null;
  contractType?: MasterItem | null;
  sourceCarrier?: MasterItem | null;
  plan?: MasterItem | null;
  pontaPass?: MasterItem | null;
  warranty?: MasterItem | null;
  allianceProduct?: MasterItem | null;
  allianceContractType?: MasterItem | null;
  swingProduct?: MasterItem | null;
  product?: MasterItem | null;
  catchStaff?: Staff | null;
  closeStaff?: Staff | null;
  registerStaff?: Staff | null;
};

export type MasterItemWithCategory = MasterItem & {
  category: MasterCategory;
};

export interface MonthlySummary {
  year: number;
  month: number;
  // au
  au_新規: number;
  au_U18O60新規: number;
  au_MNP: number;
  au_番号移行: number;
  au_機種変更: number;
  au_総販: number;
  // UQ
  uq_新規: number;
  uq_U18O60新規: number;
  uq_MNP: number;
  uq_番号移行: number;
  uq_機種変更: number;
  uq_総販: number;
  // SoftBank
  sb_新規: number;
  sb_MNP: number;
  sb_番号移行: number;
  sb_機種変更: number;
  sb_総販: number;
  // Y!mobile
  ym_新規: number;
  ym_MNP: number;
  ym_番号移行: number;
  ym_機種変更: number;
  ym_総販: number;
  // docomo
  dcm_新規: number;
  dcm_MNP: number;
  dcm_機種変更: number;
  dcm_総販: number;
  // 楽天
  rktn_新規: number;
  rktn_MNP: number;
  rktn_機種変更: number;
  rktn_総販: number;
  // オプション
  options: Record<string, number>;
  // アライアンス
  alliance: Record<string, number>;
  // +UP Collection
  products: Record<string, number>;
  // 総計
  totalMobile: number;
  totalDevices: number;
  totalPoints: number;
}

export interface StaffSummary {
  staffId: string;
  staffName: string;
  au_MNP: number;
  au_番号移行: number;
  au_機種変更: number;
  au_総販: number;
  uq_MNP: number;
  uq_番号移行: number;
  uq_機種変更: number;
  uq_総販: number;
  alliance_count: number;
  total: number;
  point: number;
}

export interface DailySummaryRow {
  date: string;
  au_MNP: number;
  au_番号移行: number;
  au_機種変更: number;
  au_総販: number;
  uq_MNP: number;
  uq_番号移行: number;
  uq_機種変更: number;
  uq_総販: number;
  alliance_count: number;
  products_count: number;
  total: number;
}

export interface KpiCard {
  label: string;
  value: number;
  target?: number;
  unit?: string;
}
