/**
 * Excelインポートスクリプト
 * 使い方: npm run import:excel [excelFilePath]
 *
 * 対応シート:
 * - プルダウン: マスタデータ（機種名・プラン等）
 * - 3月X日: 日別実績（au/UQ詳細記録のみ対応）
 *
 * TODO: SoftBank/Y!mobile/docomo/楽天の日別集計取込
 * TODO: 集計シートからの目標値取込（現在はseedで設定）
 */

import * as xlsx from "xlsx";
import { PrismaClient } from "@prisma/client";
import * as path from "path";

const prisma = new PrismaClient();

// ======================================
// ユーティリティ
// ======================================
function nonEmpty(v: any): boolean {
  return v !== null && v !== undefined && String(v).trim() !== "" && String(v) !== "#N/A";
}

function str(v: any): string {
  if (!nonEmpty(v)) return "";
  return String(v).trim().replace(/\n/g, " ");
}

async function getCatId(code: string): Promise<string> {
  const cat = await prisma.masterCategory.findUniqueOrThrow({ where: { code } });
  return cat.id;
}

async function getOrCreateItem(categoryCode: string, name: string): Promise<string | null> {
  if (!name) return null;
  const catId = await getCatId(categoryCode);
  const existing = await prisma.masterItem.findFirst({
    where: { categoryId: catId, name },
  });
  if (existing) return existing.id;
  const created = await prisma.masterItem.create({
    data: {
      categoryId: catId,
      name,
      isActive: true,
      sortOrder: 999,
    },
  });
  return created.id;
}

async function getStaffId(name: string): Promise<string | null> {
  if (!name) return null;
  const staff = await prisma.staff.findFirst({ where: { name } });
  if (staff) return staff.id;
  // 新規スタッフは作成しない（seedで登録済みのものだけ使用）
  console.warn(`  [WARN] スタッフ未登録: "${name}"`);
  return null;
}

// ======================================
// プルダウンシートのインポート
// ======================================
async function importDropdowns(wb: xlsx.WorkBook) {
  const ws = wb.Sheets["プルダウン"];
  if (!ws) {
    console.log("[SKIP] プルダウンシートが見つかりません");
    return;
  }

  const data = xlsx.utils.sheet_to_json<any[]>(ws, { header: 1, defval: null });
  console.log("[INFO] プルダウンシートの行数:", data.length);

  // TODO: Excelのプルダウンシートの構造から機種名・プランなどを動的抽出
  // 現状は seed.ts で静的に定義済み
  // 必要に応じてここに抽出ロジックを追加する

  console.log("[INFO] プルダウンシートはseed.tsで定義済みのためスキップ");
}

// ======================================
// 日別シートのインポート
// ======================================
// 日別シートの列マッピング（auセクション: B-N, UQセクション: O-AA）
const AU_COL_MAP = {
  device: 1,        // B (0-indexed)
  payment: 3,       // D
  contractType: 4,  // E
  sourceCarrier: 5, // F
  swing: 6,         // G
  catchStaff: 7,    // H
  closeStaff: 8,    // I
  registerStaff: 9, // J
  plan: 10,         // K
  pontaPass: 12,    // M
  warranty: 13,     // N
};

const UQ_COL_MAP = {
  device: 14,       // O
  payment: 16,      // Q
  contractType: 17, // R
  sourceCarrier: 18,// S
  swing: 19,        // T
  catchStaff: 20,   // U
  closeStaff: 21,   // V
  registerStaff: 22,// W
  plan: 23,         // X
  pontaPass: 25,    // Z
  warranty: 26,     // AA
};

// アライアンスセクション: AB-AH
const ALLIANCE_COL_MAP = {
  contractContent: 27, // AB
  contractType: 29,    // AD
  swing: 30,           // AE
  catchStaff: 31,      // AF
  closeStaff: 32,      // AG
  registerStaff: 33,   // AH
};

// +UPセクション: AI-AN
const UP_COL_MAP = {
  product: 34,         // AI
  swing: 36,           // AK
  catchStaff: 37,      // AL
  closeStaff: 38,      // AM
  registerStaff: 39,   // AN
};

function getCell(row: any[], colIdx: number): string {
  return str(row[colIdx]);
}

async function importDailySheet(wb: xlsx.WorkBook, sheetName: string, dateStr: string) {
  const ws = wb.Sheets[sheetName];
  if (!ws) return;

  const data = xlsx.utils.sheet_to_json<any[]>(ws, { header: 1, defval: null });
  // データ行は12行目以降（0-indexed: 11行目以降）
  const DATA_START_ROW = 11;

  let importedCount = 0;

  for (let i = DATA_START_ROW; i < data.length; i++) {
    const row = data[i] as any[];
    if (!row || row.every((v) => !nonEmpty(v))) continue;

    // --- au セクション ---
    const auDevice = getCell(row, AU_COL_MAP.device);
    const auContractType = getCell(row, AU_COL_MAP.contractType);

    if (nonEmpty(auDevice) || nonEmpty(auContractType)) {
      try {
        const carrierId = await getOrCreateItem("carrier", "au");
        const deviceId = auDevice ? await getOrCreateItem("device_au", auDevice) : null;
        const paymentId = await getOrCreateItem("payment_au", getCell(row, AU_COL_MAP.payment));
        const contractTypeId = await getOrCreateItem("contract_type_au", auContractType);
        const sourceCarrierId = await getOrCreateItem("source_carrier_au", getCell(row, AU_COL_MAP.sourceCarrier));
        const swingId = await getOrCreateItem("swing", getCell(row, AU_COL_MAP.swing));
        const catchStaffId = await getStaffId(getCell(row, AU_COL_MAP.catchStaff));
        const closeStaffId = await getStaffId(getCell(row, AU_COL_MAP.closeStaff));
        const registerStaffId = await getStaffId(getCell(row, AU_COL_MAP.registerStaff));
        const planId = await getOrCreateItem("plan_au", getCell(row, AU_COL_MAP.plan));
        const pontaPassId = await getOrCreateItem("ponta_pass", getCell(row, AU_COL_MAP.pontaPass));
        const warrantyId = await getOrCreateItem("warranty", getCell(row, AU_COL_MAP.warranty));

        await prisma.achievement.create({
          data: {
            date: new Date(dateStr),
            recordType: "MOBILE",
            carrierId,
            deviceId,
            paymentMethodId: paymentId,
            contractTypeId,
            sourceCarrierId,
            swingProductId: swingId,
            catchStaffId,
            closeStaffId,
            registerStaffId,
            planId,
            pontaPassId,
            warrantyId,
            quantity: 1,
          },
        });
        importedCount++;
      } catch (e) {
        console.error(`  [ERROR] au行 ${i + 1}:`, e);
      }
    }

    // --- UQ セクション ---
    const uqDevice = getCell(row, UQ_COL_MAP.device);
    const uqContractType = getCell(row, UQ_COL_MAP.contractType);

    if (nonEmpty(uqDevice) || nonEmpty(uqContractType)) {
      try {
        const carrierId = await getOrCreateItem("carrier", "UQ");
        const deviceId = uqDevice ? await getOrCreateItem("device_uq", uqDevice) : null;
        const paymentId = await getOrCreateItem("payment_uq", getCell(row, UQ_COL_MAP.payment));
        const contractTypeId = await getOrCreateItem("contract_type_uq", uqContractType);
        const sourceCarrierId = await getOrCreateItem("source_carrier_uq", getCell(row, UQ_COL_MAP.sourceCarrier));
        const swingId = await getOrCreateItem("swing", getCell(row, UQ_COL_MAP.swing));
        const catchStaffId = await getStaffId(getCell(row, UQ_COL_MAP.catchStaff));
        const closeStaffId = await getStaffId(getCell(row, UQ_COL_MAP.closeStaff));
        const registerStaffId = await getStaffId(getCell(row, UQ_COL_MAP.registerStaff));
        const planId = await getOrCreateItem("plan_uq", getCell(row, UQ_COL_MAP.plan));
        const pontaPassId = await getOrCreateItem("ponta_pass", getCell(row, UQ_COL_MAP.pontaPass));
        const warrantyId = await getOrCreateItem("warranty", getCell(row, UQ_COL_MAP.warranty));

        await prisma.achievement.create({
          data: {
            date: new Date(dateStr),
            recordType: "MOBILE",
            carrierId,
            deviceId,
            paymentMethodId: paymentId,
            contractTypeId,
            sourceCarrierId,
            swingProductId: swingId,
            catchStaffId,
            closeStaffId,
            registerStaffId,
            planId,
            pontaPassId,
            warrantyId,
            quantity: 1,
          },
        });
        importedCount++;
      } catch (e) {
        console.error(`  [ERROR] UQ行 ${i + 1}:`, e);
      }
    }

    // --- アライアンスセクション ---
    const allianceContent = getCell(row, ALLIANCE_COL_MAP.contractContent);
    if (nonEmpty(allianceContent)) {
      try {
        const allianceProductId = await getOrCreateItem("alliance_product", allianceContent);
        const allianceCtId = await getOrCreateItem("alliance_contract_type", getCell(row, ALLIANCE_COL_MAP.contractType));
        const swingId = await getOrCreateItem("swing", getCell(row, ALLIANCE_COL_MAP.swing));
        const catchStaffId = await getStaffId(getCell(row, ALLIANCE_COL_MAP.catchStaff));
        const closeStaffId = await getStaffId(getCell(row, ALLIANCE_COL_MAP.closeStaff));
        const registerStaffId = await getStaffId(getCell(row, ALLIANCE_COL_MAP.registerStaff));

        await prisma.achievement.create({
          data: {
            date: new Date(dateStr),
            recordType: "ALLIANCE",
            allianceProductId,
            allianceContractTypeId: allianceCtId,
            swingProductId: swingId,
            catchStaffId,
            closeStaffId,
            registerStaffId,
            quantity: 1,
          },
        });
        importedCount++;
      } catch (e) {
        console.error(`  [ERROR] アライアンス行 ${i + 1}:`, e);
      }
    }

    // --- +UPセクション ---
    const upProduct = getCell(row, UP_COL_MAP.product);
    if (nonEmpty(upProduct)) {
      try {
        const productId = await getOrCreateItem("product_up", upProduct);
        const swingId = await getOrCreateItem("swing", getCell(row, UP_COL_MAP.swing));
        const catchStaffId = await getStaffId(getCell(row, UP_COL_MAP.catchStaff));
        const closeStaffId = await getStaffId(getCell(row, UP_COL_MAP.closeStaff));
        const registerStaffId = await getStaffId(getCell(row, UP_COL_MAP.registerStaff));

        await prisma.achievement.create({
          data: {
            date: new Date(dateStr),
            recordType: "PRODUCT",
            productId,
            swingProductId: swingId,
            catchStaffId,
            closeStaffId,
            registerStaffId,
            quantity: 1,
          },
        });
        importedCount++;
      } catch (e) {
        console.error(`  [ERROR] +UP行 ${i + 1}:`, e);
      }
    }
  }

  if (importedCount > 0) {
    console.log(`  [OK] ${sheetName}: ${importedCount}件インポート`);
  }
}

// ======================================
// メイン
// ======================================
async function main() {
  const filePath = process.argv[2] ?? "/Users/watanaberyuga/Library/CloudStorage/OneDrive-個人用/エディオン河原町/2026年3月実績.xlsx";

  console.log(`\n===== Excelインポート開始 =====`);
  console.log(`ファイル: ${filePath}`);

  const wb = xlsx.readFile(filePath);
  console.log(`シート数: ${wb.SheetNames.length}`);

  // プルダウンシートのインポート
  await importDropdowns(wb);

  // 日別シートのインポート
  // 既存データをクリアしてから再インポート（upsert対応が難しいため）
  const existing = await prisma.achievement.count();
  if (existing > 0) {
    console.log(`\n[INFO] 既存実績 ${existing}件が存在します。スキップするか確認してください。`);
    console.log("[INFO] 既存データを保持してインポートを続行します...");
    // 重複インポートを防ぐため、同日のデータが既にある場合はスキップ
  }

  // 3月の全日シートを処理
  for (const sheetName of wb.SheetNames) {
    // シート名から日付を抽出 (例: "3月１日", "３月２日")
    const match = sheetName.match(/[３3]月[０-９0-9]+日/);
    if (!match) continue;

    // 全角数字を半角に変換
    const normalized = sheetName
      .replace(/[３]/g, "3")
      .replace(/[０-９]/g, (c) => String(c.charCodeAt(0) - 0xff10));

    const dayMatch = normalized.match(/3月(\d+)日/);
    if (!dayMatch) continue;

    const day = parseInt(dayMatch[1]);
    if (isNaN(day)) continue;

    const dateStr = `2026-03-${String(day).padStart(2, "0")}`;

    // 既に同日のデータがある場合はスキップ
    const dayStart = new Date(`${dateStr}T00:00:00`);
    const dayEnd = new Date(`${dateStr}T23:59:59`);
    const existingCount = await prisma.achievement.count({
      where: { date: { gte: dayStart, lte: dayEnd } },
    });

    if (existingCount > 0) {
      console.log(`[SKIP] ${sheetName} (${dateStr}): 既存${existingCount}件のためスキップ`);
      continue;
    }

    await importDailySheet(wb, sheetName, dateStr);
  }

  const total = await prisma.achievement.count();
  console.log(`\n===== インポート完了 =====`);
  console.log(`総実績件数: ${total}件`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
