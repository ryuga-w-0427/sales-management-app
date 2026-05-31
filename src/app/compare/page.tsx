"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { CARRIER_CONFIG, CARRIER_ORDER } from "@/lib/carrier-config";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { TrendingUp, TrendingDown, Minus, ArrowUpDown } from "lucide-react";

interface PeriodSummary {
  year: number;
  month: number;
  summary: Record<string, number>;
}

const now = new Date();

const CONTRACT_TYPES = ["新規", "U18O60新規", "MNP", "番号移行", "機種変更"];

const ALLIANCE_ITEMS = [
  "au光", "ED光＋", "WiMAX", "eo光", "eo光トスアップ",
  "auでんき", "au PAYカード シルバー", "au PAYカード ゴールド",
];

function DiffBadge({ current, prev }: { current: number; prev: number }) {
  const diff = current - prev;
  const rate = prev > 0 ? ((diff / prev) * 100).toFixed(1) : null;

  if (diff > 0) {
    return (
      <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
        <TrendingUp className="h-3 w-3" />
        +{diff}
        {rate && <span className="text-green-500">({rate}%)</span>}
      </span>
    );
  } else if (diff < 0) {
    return (
      <span className="flex items-center gap-1 text-red-500 text-xs font-medium">
        <TrendingDown className="h-3 w-3" />
        {diff}
        {rate && <span className="text-red-400">({rate}%)</span>}
      </span>
    );
  }
  return (
    <span className="flex items-center gap-1 text-gray-400 text-xs">
      <Minus className="h-3 w-3" />
      ±0
    </span>
  );
}

export default function ComparePage() {
  const [baseYear, setBaseYear] = useState(now.getFullYear());
  const [baseMonth, setBaseMonth] = useState(now.getMonth() + 1);
  const [compareType, setCompareType] = useState("prev_month");
  const [base, setBase] = useState<PeriodSummary | null>(null);
  const [compare, setCompare] = useState<PeriodSummary | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/summary/compare?baseYear=${baseYear}&baseMonth=${baseMonth}&compareType=${compareType}`
      );
      const data = await res.json();
      setBase(data.base);
      setCompare(data.compare);
    } finally {
      setLoading(false);
    }
  }, [baseYear, baseMonth, compareType]);

  useEffect(() => { load(); }, [load]);

  const years = [2025, 2026, 2027];
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  const compareTypeLabel: Record<string, string> = {
    prev_month: "先月比",
    prev_year: "前年比",
  };

  const compareLabel = compareTypeLabel[compareType] ?? "比較";
  const basePeriod = base ? `${base.year}年${base.month}月` : "";
  const comparePeriod = compare ? `${compare.year}年${compare.month}月` : "";

  // グラフデータ（キャリア別総販）
  const chartData = CARRIER_ORDER.map((code) => ({
    name: CARRIER_CONFIG[code].label,
    今回: base?.summary[`${code}_総販`] ?? 0,
    比較: compare?.summary[`${code}_総販`] ?? 0,
    color: CARRIER_CONFIG[code].chartColor,
  })).filter((d) => d["今回"] > 0 || d["比較"] > 0);

  // au/UQの詳細比較行
  const auRows = CONTRACT_TYPES.map((ct) => ({
    label: `au ${ct}`,
    current: base?.summary[`au_${ct}`] ?? 0,
    prev: compare?.summary[`au_${ct}`] ?? 0,
  }));
  const uqRows = CONTRACT_TYPES.map((ct) => ({
    label: `UQ ${ct}`,
    current: base?.summary[`uq_${ct}`] ?? 0,
    prev: compare?.summary[`uq_${ct}`] ?? 0,
  }));
  const summaryRows = [
    { label: "au 総販", current: base?.summary["au_総販"] ?? 0, prev: compare?.summary["au_総販"] ?? 0 },
    { label: "UQ 総販", current: base?.summary["uq_総販"] ?? 0, prev: compare?.summary["uq_総販"] ?? 0 },
    { label: "全社 総販", current: (base?.summary["au_総販"] ?? 0) + (base?.summary["uq_総販"] ?? 0), prev: (compare?.summary["au_総販"] ?? 0) + (compare?.summary["uq_総販"] ?? 0) },
    { label: "端末販売数", current: base?.summary["端末販売数"] ?? 0, prev: compare?.summary["端末販売数"] ?? 0 },
    { label: "ポイント", current: base?.summary["total_point"] ?? 0, prev: compare?.summary["total_point"] ?? 0 },
    ...ALLIANCE_ITEMS.map((item) => ({
      label: item,
      current: base?.summary[`alliance_${item}`] ?? 0,
      prev: compare?.summary[`alliance_${item}`] ?? 0,
    })),
  ];

  const CompareRow = ({ label, current, prev }: { label: string; current: number; prev: number }) => (
    <tr className="border-b hover:bg-gray-50">
      <td className="px-4 py-2.5 text-sm text-gray-700">{label}</td>
      <td className="px-4 py-2.5 text-right font-medium">{current}</td>
      <td className="px-4 py-2.5 text-right text-gray-500">{prev}</td>
      <td className="px-4 py-2.5 text-right">
        <DiffBadge current={current} prev={prev} />
      </td>
    </tr>
  );

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* ヘッダー */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold flex items-center gap-2">
            <ArrowUpDown className="h-5 w-5 text-blue-500" />
            期間比較
          </h1>
          {base && compare && (
            <p className="text-sm text-gray-500 mt-0.5">
              {basePeriod} vs {comparePeriod}（{compareLabel}）
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <Select value={String(baseYear)} onValueChange={(v) => setBaseYear(Number(v))}>
            <SelectTrigger className="w-24 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}年</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(baseMonth)} onValueChange={(v) => setBaseMonth(Number(v))}>
            <SelectTrigger className="w-20 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {months.map((m) => <SelectItem key={m} value={String(m)}>{m}月</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={compareType} onValueChange={setCompareType}>
            <SelectTrigger className="w-28 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="prev_month">先月比</SelectItem>
              <SelectItem value="prev_year">前年比</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            {loading ? "更新中..." : "更新"}
          </Button>
        </div>
      </div>

      {/* サマリーカード */}
      {base && compare && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: "全社 総販", key: "total", currentVal: (base.summary["au_総販"] ?? 0) + (base.summary["uq_総販"] ?? 0), prevVal: (compare.summary["au_総販"] ?? 0) + (compare.summary["uq_総販"] ?? 0) },
            { label: "au 総販", key: "au", currentVal: base.summary["au_総販"] ?? 0, prevVal: compare.summary["au_総販"] ?? 0 },
            { label: "UQ 総販", key: "uq", currentVal: base.summary["uq_総販"] ?? 0, prevVal: compare.summary["uq_総販"] ?? 0 },
            { label: "端末販売数", key: "device", currentVal: base.summary["端末販売数"] ?? 0, prevVal: compare.summary["端末販売数"] ?? 0 },
          ].map((kpi) => {
            const diff = kpi.currentVal - kpi.prevVal;
            const rate = kpi.prevVal > 0 ? ((diff / kpi.prevVal) * 100).toFixed(1) : null;
            const up = diff > 0;
            const down = diff < 0;
            return (
              <Card key={kpi.key} className={up ? "border-green-200" : down ? "border-red-200" : ""}>
                <CardContent className="p-4">
                  <p className="text-xs text-gray-500">{kpi.label}</p>
                  <p className="text-2xl font-bold mt-1">{kpi.currentVal}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-xs text-gray-400">{compareLabel}: {kpi.prevVal}</span>
                    <span className={`text-xs font-medium flex items-center gap-0.5 ${up ? "text-green-600" : down ? "text-red-500" : "text-gray-400"}`}>
                      {up ? <TrendingUp className="h-3 w-3" /> : down ? <TrendingDown className="h-3 w-3" /> : <Minus className="h-3 w-3" />}
                      {diff > 0 ? "+" : ""}{diff}
                      {rate && <span className="ml-0.5">({rate}%)</span>}
                    </span>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* グラフ */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">キャリア別 {compareLabel}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 text-xs text-gray-500 mb-2">
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-blue-600 inline-block" /> 今回 ({basePeriod})
              </span>
              <span className="flex items-center gap-1">
                <span className="w-3 h-3 rounded bg-gray-300 inline-block" /> 比較 ({comparePeriod})
              </span>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="今回" fill="#3b82f6" />
                <Bar dataKey="比較" fill="#d1d5db" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 詳細比較テーブル */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* au/UQ契約区分別 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">au / UQ 詳細</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[360px]">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs text-gray-500">
                    <th className="text-left px-4 py-2">項目</th>
                    <th className="text-right px-4 py-2">{basePeriod}</th>
                    <th className="text-right px-4 py-2">{comparePeriod}</th>
                    <th className="text-right px-4 py-2">差分</th>
                  </tr>
                </thead>
                <tbody>
                  {[...auRows, ...uqRows].map((row) => (
                    <CompareRow key={row.label} {...row} />
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* サマリー・アライアンス */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">全体・アライアンス</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[360px]">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs text-gray-500">
                    <th className="text-left px-4 py-2">項目</th>
                    <th className="text-right px-4 py-2">{basePeriod}</th>
                    <th className="text-right px-4 py-2">{comparePeriod}</th>
                    <th className="text-right px-4 py-2">差分</th>
                  </tr>
                </thead>
                <tbody>
                  {summaryRows.map((row) => (
                    <CompareRow key={row.label} {...row} />
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
