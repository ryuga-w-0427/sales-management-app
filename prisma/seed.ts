import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding...");

  // ===== 店舗 =====
  const storePasswordHash = await bcrypt.hash("K074834", 12);
  // 旧コード KWR があれば更新
  const existingByKWR = await prisma.store.findUnique({ where: { code: "KWR" } });
  if (existingByKWR) {
    await prisma.store.update({
      where: { code: "KWR" },
      data: { name: "エディオン京都河原町本店", code: "K074834", passwordHash: storePasswordHash },
    });
  }
  const store = await prisma.store.upsert({
    where: { code: "K074834" },
    update: { name: "エディオン京都河原町本店", passwordHash: storePasswordHash },
    create: {
      name: "エディオン京都河原町本店",
      code: "K074834",
      passwordHash: storePasswordHash,
    },
  });
  console.log(`Store: ${store.name} (${store.code})`);

  // ===== 旧 admin アカウントを無効化 =====
  await prisma.user.updateMany({
    where: { email: "admin@sales.local" },
    data: { isActive: false },
  });

  // ===== システム管理者: 渡邊竜雅 =====
  const superAdminPasswordHash = await bcrypt.hash("K074834", 12);
  // storeId + name の複合ユニーク制約に対応して findFirst + upsert
  const existingAdmin = await prisma.user.findFirst({
    where: { name: "渡邊竜雅", storeId: store.id },
  });
  const superAdmin = existingAdmin
    ? await prisma.user.update({
        where: { id: existingAdmin.id },
        data: {
          role: "SUPER_ADMIN",
          passwordHash: superAdminPasswordHash,
          isActive: true,
          mustChangePassword: true,
        },
      })
    : await prisma.user.create({
        data: {
          name: "渡邊竜雅",
          passwordHash: superAdminPasswordHash,
          role: "SUPER_ADMIN",
          storeId: store.id,
          isActive: true,
          mustChangePassword: true,
        },
      });
  console.log(`Super admin: ${superAdmin.name} (role: ${superAdmin.role})`);

  // ===== カテゴリ =====
  const categories = [
    { code: "carrier", name: "キャリア", sortOrder: 1 },
    { code: "device_au", name: "au機種", sortOrder: 2 },
    { code: "device_uq", name: "UQ機種", sortOrder: 3 },
    { code: "payment_au", name: "au支払い方法", sortOrder: 4 },
    { code: "payment_uq", name: "UQ支払い方法", sortOrder: 5 },
    { code: "contract_type_au", name: "au契約区分", sortOrder: 6 },
    { code: "contract_type_uq", name: "UQ契約区分", sortOrder: 7 },
    { code: "contract_type_sb", name: "SB/YM契約区分", sortOrder: 8 },
    { code: "contract_type_dcm", name: "docomo契約区分", sortOrder: 9 },
    { code: "contract_type_rktn", name: "楽天契約区分", sortOrder: 10 },
    { code: "source_carrier_au", name: "au移転元", sortOrder: 11 },
    { code: "source_carrier_uq", name: "UQ移転元", sortOrder: 12 },
    { code: "plan_au", name: "auプラン", sortOrder: 13 },
    { code: "plan_uq", name: "UQプラン", sortOrder: 14 },
    { code: "ponta_pass", name: "Pontaパス", sortOrder: 15 },
    { code: "warranty", name: "保証", sortOrder: 16 },
    { code: "alliance_product", name: "アライアンス商材", sortOrder: 17 },
    { code: "alliance_contract_type", name: "アライアンス契約区分", sortOrder: 18 },
    { code: "product_up", name: "+UP Collection商材", sortOrder: 19 },
    { code: "swing", name: "アライアンススイング", sortOrder: 20 },
  ];

  for (const cat of categories) {
    await prisma.masterCategory.upsert({
      where: { code: cat.code },
      update: { name: cat.name, sortOrder: cat.sortOrder },
      create: cat,
    });
  }

  const getCatId = async (code: string) => {
    const cat = await prisma.masterCategory.findUniqueOrThrow({ where: { code } });
    return cat.id;
  };

  // ===== キャリア =====
  const carrierId = await getCatId("carrier");
  const carriers = [
    { name: "au",       code: "au",       countsAsDeviceSales: true,  sortOrder: 1 },
    { name: "UQ",       code: "uq",       countsAsDeviceSales: true,  sortOrder: 2 },
    { name: "SoftBank", code: "softbank", countsAsDeviceSales: false, sortOrder: 3 },
    { name: "Y!mobile", code: "ymobile",  countsAsDeviceSales: false, sortOrder: 4 },
    { name: "docomo",   code: "docomo",   countsAsDeviceSales: false, sortOrder: 5 },
    { name: "楽天",     code: "rakuten",  countsAsDeviceSales: false, sortOrder: 6 },
  ];
  for (const c of carriers) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: carrierId, name: c.name } },
      update: { sortOrder: c.sortOrder, code: c.code, countsAsDeviceSales: c.countsAsDeviceSales },
      create: { categoryId: carrierId, name: c.name, sortOrder: c.sortOrder, code: c.code, countsAsDeviceSales: c.countsAsDeviceSales },
    });
  }

  // ===== au機種 =====
  const auDeviceCatId = await getCatId("device_au");
  const auDevices = [
    "SIM",
    "iPhone17/256", "iPhone17/512",
    "iPhoneAir/256", "iPhoneAir/512",
    "iPhone17Pro/256", "iPhone17Pro/512",
    "iPhone17ProMAX/256", "iPhone17ProMAX/512",
    "iPhone16/128", "iPhone16e/128", "iPhone16e/256",
    "iPhone17e/256", "iPhone17e/512",
    "Pixel10/128", "Pixel10/256", "Pixel10Pro", "Pixel10ProXL", "Pixel10ProFold",
    "Pixel9a", "Pixel9",
    "Galaxy S26", "Galaxy S26 Ultra", "Galaxy S26+", "Galaxy S25", "Galaxy A25",
    "AQUOS sense10", "BASIO active２",
    "XPERIA 1Ⅶ", "XPERIA 10Ⅶ",
    "arrows we2", "らくらくスマホLite",
    "OPPO A5", "OPPO Find X9",
    "かんたんケータイライト", "mamorino6",
  ];
  for (let i = 0; i < auDevices.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: auDeviceCatId, name: auDevices[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: auDeviceCatId, name: auDevices[i], sortOrder: i + 1 },
    });
  }

  // ===== UQ機種 =====
  const uqDeviceCatId = await getCatId("device_uq");
  const uqDevices = [
    "SIM",
    "iPhone16e/128", "iPhone16e/256", "iPhone16/128",
    "iPhone17e/256", "iPhone17e/512",
    "Pixel9a",
    "Galaxy A25",
    "BASIO active3",
    "motorola edge 60",
    "OPPO Reno13A", "OPPO A5",
    "arrows we2", "らくらくスマホLite",
  ];
  for (let i = 0; i < uqDevices.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: uqDeviceCatId, name: uqDevices[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: uqDeviceCatId, name: uqDevices[i], sortOrder: i + 1 },
    });
  }

  // ===== au支払い =====
  const auPayCatId = await getCatId("payment_au");
  const auPayments = ["一括", "スマトク", "スマトク+", "通常分割"];
  for (let i = 0; i < auPayments.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: auPayCatId, name: auPayments[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: auPayCatId, name: auPayments[i], sortOrder: i + 1 },
    });
  }

  // ===== UQ支払い =====
  const uqPayCatId = await getCatId("payment_uq");
  const uqPayments = ["一括", "スマトク", "通常分割"];
  for (let i = 0; i < uqPayments.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: uqPayCatId, name: uqPayments[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: uqPayCatId, name: uqPayments[i], sortOrder: i + 1 },
    });
  }

  // ===== 契約区分 =====
  const contractTypes = ["新規", "U18O60新規", "MNP", "番号移行", "機種変更", "端末のみ"];
  for (const catCode of ["contract_type_au", "contract_type_uq"]) {
    const catId = await getCatId(catCode);
    for (let i = 0; i < contractTypes.length; i++) {
      await prisma.masterItem.upsert({
        where: { categoryId_name: { categoryId: catId, name: contractTypes[i] } },
        update: { sortOrder: i + 1 },
        create: { categoryId: catId, name: contractTypes[i], sortOrder: i + 1 },
      });
    }
  }

  const sbContractTypes = ["新規", "MNP", "番号移行", "機種変更"];
  const sbCatId = await getCatId("contract_type_sb");
  for (let i = 0; i < sbContractTypes.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: sbCatId, name: sbContractTypes[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: sbCatId, name: sbContractTypes[i], sortOrder: i + 1 },
    });
  }

  for (const catCode of ["contract_type_dcm", "contract_type_rktn"]) {
    const catId = await getCatId(catCode);
    const types = ["新規", "MNP", "機種変更"];
    for (let i = 0; i < types.length; i++) {
      await prisma.masterItem.upsert({
        where: { categoryId_name: { categoryId: catId, name: types[i] } },
        update: { sortOrder: i + 1 },
        create: { categoryId: catId, name: types[i], sortOrder: i + 1 },
      });
    }
  }

  // ===== 移転元 =====
  const auSourceCatId = await getCatId("source_carrier_au");
  const auSources = ["UQ", "SoftBank", "Y!mobile", "docomo", "楽天", "その他"];
  for (let i = 0; i < auSources.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: auSourceCatId, name: auSources[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: auSourceCatId, name: auSources[i], sortOrder: i + 1 },
    });
  }
  const uqSourceCatId = await getCatId("source_carrier_uq");
  const uqSources = ["au", "SoftBank", "Y!mobile", "docomo", "楽天", "その他"];
  for (let i = 0; i < uqSources.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: uqSourceCatId, name: uqSources[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: uqSourceCatId, name: uqSources[i], sortOrder: i + 1 },
    });
  }

  // ===== auプラン =====
  const auPlanCatId = await getCatId("plan_au");
  const auPlans = [
    "VLマネ活２", "VLマネ活２バンドル",
    "VL", "VLバンドル",
    "使い放題MAX＋", "使い放題MAX＋バンドル",
    "U12バリュー", "U18バリュー", "シニアバリュー",
    "スマホミニ＋",
    "ケータイプラン", "キッズプラン",
    "その他プラン",
  ];
  for (let i = 0; i < auPlans.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: auPlanCatId, name: auPlans[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: auPlanCatId, name: auPlans[i], sortOrder: i + 1 },
    });
  }

  // ===== UQプラン =====
  const uqPlanCatId = await getCatId("plan_uq");
  const uqPlans = [
    "コミコミバリュー増量", "コミコミバリュー",
    "トクトク2増量", "トクトク2",
    "3Gのりかえプラン",
    "その他プラン",
  ];
  for (let i = 0; i < uqPlans.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: uqPlanCatId, name: uqPlans[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: uqPlanCatId, name: uqPlans[i], sortOrder: i + 1 },
    });
  }

  // ===== Pontaパス =====
  const pontaCatId = await getCatId("ponta_pass");
  const pontaItems = ["加入", "既存"];
  for (let i = 0; i < pontaItems.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: pontaCatId, name: pontaItems[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: pontaCatId, name: pontaItems[i], sortOrder: i + 1 },
    });
  }

  // ===== 保証 =====
  const warrantyCatId = await getCatId("warranty");
  const warranties = ["AppleCare", "故障紛失", "e保険", "持込保証"];
  for (let i = 0; i < warranties.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: warrantyCatId, name: warranties[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: warrantyCatId, name: warranties[i], sortOrder: i + 1 },
    });
  }

  // ===== アライアンス商材 =====
  const allianceCatId = await getCatId("alliance_product");
  const allianceProducts = [
    "au光", "ED光＋", "WiMAX", "eo光", "eo光トスアップ",
    "auでんき", "au PAYカード シルバー", "au PAYカード ゴールド",
    "Rakuten光", "Rakuten Turbo", "Rakuten Pocket Wi-Fi",
    "SB光", "Air",
    "ドコモ光", "HOME 5G",
  ];
  for (let i = 0; i < allianceProducts.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: allianceCatId, name: allianceProducts[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: allianceCatId, name: allianceProducts[i], sortOrder: i + 1 },
    });
  }

  // ===== アライアンス契約区分 =====
  const allianceCtCatId = await getCatId("alliance_contract_type");
  const allianceCtTypes = [
    "戸10G新規", "戸10G事変", "戸1G新規", "戸1G事変", "戸1G転用",
    "集10G新規", "集10G事変", "集1G新規", "集1G事変", "集1G転用",
    "新規", "MNP", "機種変更",
  ];
  for (let i = 0; i < allianceCtTypes.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: allianceCtCatId, name: allianceCtTypes[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: allianceCtCatId, name: allianceCtTypes[i], sortOrder: i + 1 },
    });
  }

  // ===== +UP Collection商材 =====
  const upCatId = await getCatId("product_up");
  const upProducts = ["Norton", "Xiaomi TV", "Chrome BOOK", "Mobile Keeper", "ZenScreen", "SKYWORTH"];
  for (let i = 0; i < upProducts.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: upCatId, name: upProducts[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: upCatId, name: upProducts[i], sortOrder: i + 1 },
    });
  }

  // ===== スイング =====
  const swingCatId = await getCatId("swing");
  const swingItems = ["ED光＋", "eo光", "WiMAX"];
  for (let i = 0; i < swingItems.length; i++) {
    await prisma.masterItem.upsert({
      where: { categoryId_name: { categoryId: swingCatId, name: swingItems[i] } },
      update: { sortOrder: i + 1 },
      create: { categoryId: swingCatId, name: swingItems[i], sortOrder: i + 1 },
    });
  }

  // ===== スタッフ (storeId=store.id、増員のみ null) =====
  const staffList = [
    { name: "有田", kana: "アリタ", role: "staff", sortOrder: 1, storeId: store.id },
    { name: "矢口", kana: "ヤグチ", role: "staff", sortOrder: 2, storeId: store.id },
    { name: "原田", kana: "ハラダ", role: "staff", sortOrder: 3, storeId: store.id },
    { name: "田中", kana: "タナカ", role: "staff", sortOrder: 4, storeId: store.id },
    { name: "松添", kana: "マツゾエ", role: "staff", sortOrder: 5, storeId: store.id },
    { name: "後藤", kana: "ゴトウ", role: "staff", sortOrder: 6, storeId: store.id },
    { name: "渡邊", kana: "ワタナベ", role: "staff", sortOrder: 7, storeId: store.id },
    { name: "北村", kana: "キタムラ", role: "staff", sortOrder: 8, storeId: store.id },
    { name: "増員", kana: "ゾウイン", role: "parttime", sortOrder: 99, storeId: null },
  ];
  for (const staff of staffList) {
    if (staff.storeId === null) {
      // NULL storeId は Prisma upsert の unique に使えないため findFirst + create/update で対応
      const existing = await prisma.staff.findFirst({ where: { name: staff.name, storeId: null } });
      if (existing) {
        await prisma.staff.update({ where: { id: existing.id }, data: { kana: staff.kana, sortOrder: staff.sortOrder } });
      } else {
        await prisma.staff.create({ data: staff });
      }
    } else {
      await prisma.staff.upsert({
        where: { name_storeId: { name: staff.name, storeId: staff.storeId } },
        update: { kana: staff.kana, sortOrder: staff.sortOrder },
        create: staff,
      });
    }
  }

  // ===== 月間目標 (2026年3月) =====
  const targets = [
    { categoryCode: "au_新規", targetValue: 0 },
    { categoryCode: "au_U18O60新規", targetValue: 2 },
    { categoryCode: "au_MNP", targetValue: 27 },
    { categoryCode: "au_番号移行", targetValue: 18 },
    { categoryCode: "au_機種変更", targetValue: 28 },
    { categoryCode: "au_総販", targetValue: 75 },
    { categoryCode: "uq_新規", targetValue: 0 },
    { categoryCode: "uq_U18O60新規", targetValue: 8 },
    { categoryCode: "uq_MNP", targetValue: 185 },
    { categoryCode: "uq_番号移行", targetValue: 10 },
    { categoryCode: "uq_機種変更", targetValue: 5 },
    { categoryCode: "uq_総販", targetValue: 208 },
    { categoryCode: "alliance_au光", targetValue: 1 },
    { categoryCode: "alliance_ED光＋", targetValue: 35 },
    { categoryCode: "alliance_WiMAX", targetValue: 30 },
    { categoryCode: "alliance_eo光トスアップ", targetValue: 12 },
    { categoryCode: "alliance_auでんき", targetValue: 16 },
    { categoryCode: "alliance_au PAYカード シルバー", targetValue: 18 },
    { categoryCode: "alliance_au PAYカード ゴールド", targetValue: 2 },
  ];
  for (const t of targets) {
    const existing = await prisma.monthlyTarget.findFirst({
      where: { year: 2026, month: 3, storeId: store.id, categoryCode: t.categoryCode, targetItemId: "" },
    });
    if (existing) {
      await prisma.monthlyTarget.update({ where: { id: existing.id }, data: { targetValue: t.targetValue } });
    } else {
      await prisma.monthlyTarget.create({
        data: { year: 2026, month: 3, storeId: store.id, categoryCode: t.categoryCode, targetItemId: "", targetValue: t.targetValue },
      });
    }
  }

  console.log("Seed completed!");
  console.log(`\n=== ログイン情報 ===`);
  console.log(`  店舗名          : エディオン京都河原町本店`);
  console.log(`  拠点コード      : K074834`);
  console.log(`  ユーザー名      : 渡邊竜雅`);
  console.log(`  初期パスワード  : K074834  ← 初回ログイン後に必ず変更してください`);
  console.log(`  店舗パスワード  : K074834`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
