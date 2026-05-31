"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { achievementSchema, type AchievementInput } from "@/lib/validations";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";

interface Props {
  initialData?: any;
  onSuccess: () => void;
  onCancel: () => void;
}

const CARRIER_DEVICE_MAP: Record<string, string> = {
  au: "device_au",
  UQ: "device_uq",
};

const CARRIER_PAYMENT_MAP: Record<string, string> = {
  au: "payment_au",
  UQ: "payment_uq",
};

const CARRIER_CONTRACT_MAP: Record<string, string> = {
  au: "contract_type_au",
  UQ: "contract_type_uq",
  SoftBank: "contract_type_sb",
  "Y!mobile": "contract_type_sb",
  docomo: "contract_type_dcm",
  楽天: "contract_type_rktn",
};

const CARRIER_SOURCE_MAP: Record<string, string> = {
  au: "source_carrier_au",
  UQ: "source_carrier_uq",
};

const CARRIER_PLAN_MAP: Record<string, string> = {
  au: "plan_au",
  UQ: "plan_uq",
};

export function AchievementForm({ initialData, onSuccess, onCancel }: Props) {
  const [masters, setMasters] = useState<Record<string, any[]>>({});
  const [staffList, setStaffList] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [carrierName, setCarrierName] = useState("");

  const defaultDate = initialData
    ? new Date(initialData.date).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm<AchievementInput>({
    resolver: zodResolver(achievementSchema),
    defaultValues: {
      date: defaultDate,
      recordType: initialData?.recordType ?? "MOBILE",
      carrierId: initialData?.carrierId ?? "",
      deviceId: initialData?.deviceId ?? "",
      paymentMethodId: initialData?.paymentMethodId ?? "",
      contractTypeId: initialData?.contractTypeId ?? "",
      sourceCarrierId: initialData?.sourceCarrierId ?? "",
      planId: initialData?.planId ?? "",
      pontaPassId: initialData?.pontaPassId ?? "",
      warrantyId: initialData?.warrantyId ?? "",
      allianceProductId: initialData?.allianceProductId ?? "",
      allianceContractTypeId: initialData?.allianceContractTypeId ?? "",
      swingProductId: initialData?.swingProductId ?? "",
      swingType: initialData?.swingType ?? "",
      productId: initialData?.productId ?? "",
      catchStaffId: initialData?.catchStaffId ?? "",
      closeStaffId: initialData?.closeStaffId ?? "",
      registerStaffId: initialData?.registerStaffId ?? "",
      quantity: initialData?.quantity ?? 1,
      point: initialData?.point ?? undefined,
      memo: initialData?.memo ?? "",
    },
  });

  const recordType = watch("recordType");
  const carrierId = watch("carrierId");

  useEffect(() => {
    Promise.all([
      fetch("/api/masters").then((r) => r.json()),
      fetch("/api/staff").then((r) => r.json()),
    ]).then(([items, staff]) => {
      const map: Record<string, any[]> = {};
      for (const item of items) {
        if (!map[item.category?.code]) map[item.category?.code] = [];
        if (item.isActive) map[item.category?.code].push(item);
      }
      setMasters(map);
      setStaffList(staff.filter((s: any) => s.isActive));
    });
  }, []);

  useEffect(() => {
    if (carrierId && masters.carrier) {
      const found = masters.carrier.find((c) => c.id === carrierId);
      setCarrierName(found?.name ?? "");
    } else {
      setCarrierName("");
    }
  }, [carrierId, masters.carrier]);

  const onSubmit = async (data: AchievementInput) => {
    setLoading(true);
    try {
      const clean = (v: any) => (v === "" || v === undefined ? null : v);
      const payload = {
        ...data,
        carrierId: clean(data.carrierId),
        deviceId: clean(data.deviceId),
        paymentMethodId: clean(data.paymentMethodId),
        contractTypeId: clean(data.contractTypeId),
        sourceCarrierId: clean(data.sourceCarrierId),
        planId: clean(data.planId),
        pontaPassId: clean(data.pontaPassId),
        warrantyId: clean(data.warrantyId),
        allianceProductId: clean(data.allianceProductId),
        allianceContractTypeId: clean(data.allianceContractTypeId),
        swingProductId: clean(data.swingProductId),
        swingType: clean(data.swingType),
        productId: clean(data.productId),
        catchStaffId: clean(data.catchStaffId),
        closeStaffId: clean(data.closeStaffId),
        registerStaffId: clean(data.registerStaffId),
      };

      const url = initialData ? `/api/achievements/${initialData.id}` : "/api/achievements";
      const method = initialData ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        onSuccess();
      } else {
        const err = await res.json();
        alert(JSON.stringify(err));
      }
    } finally {
      setLoading(false);
    }
  };

  const SelectField = ({
    label, name, catCode, required = false, placeholder = "選択なし",
  }: {
    label: string;
    name: keyof AchievementInput;
    catCode: string;
    required?: boolean;
    placeholder?: string;
  }) => {
    const items = masters[catCode] ?? [];
    const current = watch(name) as string;
    // include initially selected inactive item if editing
    const displayItems = [...items];
    if (initialData && initialData[name] && !items.find((i) => i.id === initialData[name])) {
      // item was deactivated after save - still show it
    }
    return (
      <div className="space-y-1">
        <Label className="text-xs text-gray-600">
          {label}{required && <span className="text-red-500 ml-0.5">*</span>}
        </Label>
        <Select value={current ?? ""} onValueChange={(v) => setValue(name, v === "_none" ? "" : v)}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder={placeholder} />
          </SelectTrigger>
          <SelectContent>
            {!required && <SelectItem value="_none">{placeholder}</SelectItem>}
            {items.map((item) => (
              <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  const StaffField = ({ label, name }: { label: string; name: keyof AchievementInput }) => {
    const current = watch(name) as string;
    return (
      <div className="space-y-1">
        <Label className="text-xs text-gray-600">{label}</Label>
        <Select value={current ?? ""} onValueChange={(v) => setValue(name, v === "_none" ? "" : v)}>
          <SelectTrigger className="h-9">
            <SelectValue placeholder="選択なし" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="_none">選択なし</SelectItem>
            {staffList.map((s) => (
              <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      {/* 基本情報 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-gray-600">日付 <span className="text-red-500">*</span></Label>
          <Input type="date" className="h-9" {...register("date")} />
          {errors.date && <p className="text-xs text-red-500">{errors.date.message}</p>}
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-gray-600">実績タイプ <span className="text-red-500">*</span></Label>
          <Select
            value={watch("recordType")}
            onValueChange={(v) => setValue("recordType", v as any)}
          >
            <SelectTrigger className="h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="MOBILE">キャリア契約</SelectItem>
              <SelectItem value="ALLIANCE">アライアンス+OTT</SelectItem>
              <SelectItem value="PRODUCT">+UP Collection</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* MOBILE */}
      {recordType === "MOBILE" && (
        <>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectField label="キャリア" name="carrierId" catCode="carrier" required />
            <SelectField
              label="機種"
              name="deviceId"
              catCode={CARRIER_DEVICE_MAP[carrierName] ?? "device_au"}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <SelectField
              label="支払い"
              name="paymentMethodId"
              catCode={CARRIER_PAYMENT_MAP[carrierName] ?? "payment_au"}
            />
            <SelectField
              label="契約区分"
              name="contractTypeId"
              catCode={CARRIER_CONTRACT_MAP[carrierName] ?? "contract_type_au"}
            />
            <SelectField
              label="移転元"
              name="sourceCarrierId"
              catCode={CARRIER_SOURCE_MAP[carrierName] ?? "source_carrier_au"}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectField
              label="プラン"
              name="planId"
              catCode={CARRIER_PLAN_MAP[carrierName] ?? "plan_au"}
            />
            <SelectField label="Pontaパス" name="pontaPassId" catCode="ponta_pass" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectField label="保証" name="warrantyId" catCode="warranty" />
            <SelectField label="スイング商材" name="swingProductId" catCode="swing" />
          </div>
          {watch("swingProductId") && watch("swingProductId") !== "" && (
            <div className="space-y-1">
              <Label className="text-xs text-gray-600">スイング種別</Label>
              <Select value={watch("swingType") ?? ""} onValueChange={(v) => setValue("swingType", v)}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="選択なし" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="振り">振り（推薦）</SelectItem>
                  <SelectItem value="振られ">振られ（受け取り）</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}
        </>
      )}

      {/* ALLIANCE */}
      {recordType === "ALLIANCE" && (
        <>
          <Separator />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <SelectField label="アライアンス商材" name="allianceProductId" catCode="alliance_product" required />
            <SelectField label="契約区分" name="allianceContractTypeId" catCode="alliance_contract_type" />
          </div>
          <SelectField label="スイング種別（アライアンス）" name="swingProductId" catCode="swing" />
        </>
      )}

      {/* PRODUCT */}
      {recordType === "PRODUCT" && (
        <>
          <Separator />
          <SelectField label="+UP Collection 商材" name="productId" catCode="product_up" required />
          <SelectField label="スイング（アライアンス連携）" name="swingProductId" catCode="swing" />
        </>
      )}

      {/* スタッフ */}
      <Separator />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <StaffField label="キャッチ担当" name="catchStaffId" />
        <StaffField label="クローズ担当" name="closeStaffId" />
        <StaffField label="登録担当" name="registerStaffId" />
      </div>

      {/* その他 */}
      <Separator />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <div className="space-y-1">
          <Label className="text-xs text-gray-600">数量</Label>
          <Input type="number" min={1} className="h-9" {...register("quantity", { valueAsNumber: true })} />
        </div>
        <div className="space-y-1">
          <Label className="text-xs text-gray-600">ポイント</Label>
          <Input type="number" step="0.5" min={0} className="h-9" {...register("point", { valueAsNumber: true })} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="text-xs text-gray-600">メモ</Label>
        <Textarea className="h-20 resize-none" {...register("memo")} placeholder="備考など" />
      </div>

      {/* ボタン */}
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel}>キャンセル</Button>
        <Button type="submit" disabled={loading}>
          {loading ? "保存中..." : initialData ? "更新する" : "登録する"}
        </Button>
      </div>
    </form>
  );
}
