"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { formatYearMonth, formatPercent, progressBgColor } from "@/lib/utils";
import { CARRIER_CONFIG } from "@/lib/carrier-config";
import { Download } from "lucide-react";

const AU_ROWS = ["新規", "U18O60新規", "MNP", "番号移行", "機種変更", "総販"];
const UQ_ROWS = ["新規", "U18O60新規", "MNP", "番号移行", "機種変更", "総販"];
const ALLIANCE_ITEMS = [
  "au光", "ED光＋", "WiMAX", "eo光", "eo光トスアップ",
  "auでんき", "au PAYカード シルバー", "au PAYカード ゴールド",
];

const now = new Date();

export default function MonthlyPage() {
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [targets, setTargets] = useState<{ categoryCode: string; targetValue: number }[]>([]);
  const [staffData, setStaffData] = useState<any[]>([]);
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [monthly, staff, daily] = await Promise.all([
        fetch(`/api/summary/monthly?year=${year}&month=${month}`).then((r) => r.json()),
        fetch(`/api/summary/staff?year=${year}&month=${month}`).then((r) => r.json()),
        fetch(`/api/summary/daily?year=${year}&month=${month}`).then((r) => r.json()),
      ]);
      setSummary(monthly.summary ?? {});
      setTargets(monthly.targets ?? []);
      setStaffData(staff ?? []);
      setDailyData(daily ?? []);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { load(); }, [load]);

  const getTarget = (code: string) =>
    targets.find((t) => t.categoryCode === code)?.targetValue ?? 0;

  const handleCsvExport = () => {
    const url = `/api/export?year=${year}&month=${month}&format=csv`;
    const a = document.createElement("a");
    a.href = url;
    a.click();
  };

  const years = [2025, 2026, 2027];
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  const ProgressRow = ({
    label, value, targetCode, indent = false,
  }: { label: string; value: number; targetCode: string; indent?: boolean }) => {
    const target = getTarget(targetCode);
    const rate = target > 0 ? value / target : 0;
    return (
      <tr className="border-b hover:bg-gray-50">
        <td className={`px-4 py-2 text-sm ${indent ? "pl-8 text-gray-600" : "font-medium"}`}>
          {label}
        </td>
        <td className="px-4 py-2 text-right font-bold">{value}</td>
        <td className="px-4 py-2 text-right text-gray-500">{target > 0 ? target : "-"}</td>
        <td className="px-4 py-2 text-right">
          {target > 0 ? (
            <span className={rate >= 1 ? "text-green-600 font-semibold" : rate >= 0.7 ? "text-yellow-600" : "text-red-500"}>
              {formatPercent(rate)}
            </span>
          ) : "-"}
        </td>
        <td className="px-4 py-2 text-right text-gray-500">
          {target > 0 ? (value - target >= 0 ? `+${value - target}` : value - target) : "-"}
        </td>
        <td className="px-4 py-2 w-24 hidden sm:table-cell">
          {target > 0 && (
            <div className="w-full bg-gray-100 rounded-full h-1.5">
              <div
                className={`h-1.5 rounded-full ${progressBgColor(rate)}`}
                style={{ width: `${Math.min(rate * 100, 100)}%` }}
              />
            </div>
          )}
        </td>
      </tr>
    );
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">月次集計</h1>
          <p className="text-sm text-gray-500">{formatYearMonth(year, month)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-24"><SelectValue /></SelectTrigger>
            <SelectContent>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}年</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
            <SelectTrigger className="w-20"><SelectValue /></SelectTrigger>
            <SelectContent>
              {months.map((m) => <SelectItem key={m} value={String(m)}>{m}月</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={handleCsvExport}>
            <Download className="h-4 w-4" />
            CSV出力
          </Button>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            更新
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* au集計 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: CARRIER_CONFIG.au.chartColor }}
              >
                au
              </span>
              au 実績
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[360px]">
              <thead>
                <tr className="border-b bg-gray-50 text-xs text-gray-500">
                  <th className="text-left px-4 py-2">項目</th>
                  <th className="text-right px-4 py-2">実績</th>
                  <th className="text-right px-4 py-2">目標</th>
                  <th className="text-right px-4 py-2">進捗</th>
                  <th className="text-right px-4 py-2">差分</th>
                  <th className="px-4 py-2 w-24 hidden sm:table-cell">バー</th>
                </tr>
              </thead>
              <tbody>
                {AU_ROWS.map((row) => (
                  <ProgressRow
                    key={row}
                    label={row}
                    value={summary[`au_${row}`] ?? 0}
                    targetCode={`au_${row}`}
                    indent={row !== "総販"}
                  />
                ))}
              </tbody>
            </table>
            </div>
          </CardContent>
        </Card>

        {/* UQ集計 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <span
                className="text-xs font-bold px-2 py-0.5 rounded-full text-white"
                style={{ backgroundColor: CARRIER_CONFIG.uq.chartColor }}
              >
                UQ
              </span>
              UQ 実績
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[360px]">
              <thead>
                <tr className="border-b bg-gray-50 text-xs text-gray-500">
                  <th className="text-left px-4 py-2">項目</th>
                  <th className="text-right px-4 py-2">実績</th>
                  <th className="text-right px-4 py-2">目標</th>
                  <th className="text-right px-4 py-2">進捗</th>
                  <th className="text-right px-4 py-2">差分</th>
                  <th className="px-4 py-2 w-24 hidden sm:table-cell">バー</th>
                </tr>
              </thead>
              <tbody>
                {UQ_ROWS.map((row) => (
                  <ProgressRow
                    key={row}
                    label={row}
                    value={summary[`uq_${row}`] ?? 0}
                    targetCode={`uq_${row}`}
                    indent={row !== "総販"}
                  />
                ))}
              </tbody>
            </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* アライアンス */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">アライアンス+OTT 実績</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-xs text-gray-500">
                <th className="text-left px-4 py-2">商材</th>
                <th className="text-right px-4 py-2">実績</th>
                <th className="text-right px-4 py-2">目標</th>
                <th className="text-right px-4 py-2">進捗</th>
                <th className="text-right px-4 py-2">差分</th>
                <th className="px-4 py-2 w-40">バー</th>
              </tr>
            </thead>
            <tbody>
              {ALLIANCE_ITEMS.map((item) => (
                <ProgressRow
                  key={item}
                  label={item}
                  value={summary[`alliance_${item}`] ?? 0}
                  targetCode={`alliance_${item}`}
                />
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* スタッフ別 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">スタッフ別実績</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs text-gray-500">
                  <th className="text-left px-4 py-2">スタッフ</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.au.chartColor }}>au MNP</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.au.chartColor }}>au 番移</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.au.chartColor }}>au 機変</th>
                  <th className="text-right px-4 py-2 font-semibold" style={{ color: CARRIER_CONFIG.au.chartColor }}>au 総販</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.uq.chartColor }}>UQ MNP</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.uq.chartColor }}>UQ 番移</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.uq.chartColor }}>UQ 機変</th>
                  <th className="text-right px-4 py-2 font-semibold" style={{ color: CARRIER_CONFIG.uq.chartColor }}>UQ 総販</th>
                  <th className="text-right px-4 py-2 font-semibold">合計</th>
                </tr>
              </thead>
              <tbody>
                {staffData.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="text-center py-8 text-gray-400">データがありません</td>
                  </tr>
                ) : (
                  staffData.map((s: any) => (
                    <tr key={s.staffId} className="border-b hover:bg-gray-50">
                      <td className="px-4 py-2 font-medium">{s.staffName}</td>
                      <td className="px-4 py-2 text-right">{s.counts?.["au_MNP"] ?? 0}</td>
                      <td className="px-4 py-2 text-right">{s.counts?.["au_番号移行"] ?? 0}</td>
                      <td className="px-4 py-2 text-right">{s.counts?.["au_機種変更"] ?? 0}</td>
                      <td className="px-4 py-2 text-right font-medium">{s.counts?.["au_総販"] ?? 0}</td>
                      <td className="px-4 py-2 text-right">{s.counts?.["uq_MNP"] ?? 0}</td>
                      <td className="px-4 py-2 text-right">{s.counts?.["uq_番号移行"] ?? 0}</td>
                      <td className="px-4 py-2 text-right">{s.counts?.["uq_機種変更"] ?? 0}</td>
                      <td className="px-4 py-2 text-right font-medium">{s.counts?.["uq_総販"] ?? 0}</td>
                      <td className="px-4 py-2 text-right font-bold text-blue-600">{s.total}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 日別 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">日別実績</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50 text-xs text-gray-500">
                  <th className="text-left px-4 py-2">日付</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.au.chartColor }}>au MNP</th>
                  <th className="text-right px-4 py-2 font-semibold" style={{ color: CARRIER_CONFIG.au.chartColor }}>au 総販</th>
                  <th className="text-right px-4 py-2" style={{ color: CARRIER_CONFIG.uq.chartColor }}>UQ MNP</th>
                  <th className="text-right px-4 py-2 font-semibold" style={{ color: CARRIER_CONFIG.uq.chartColor }}>UQ 総販</th>
                  <th className="text-right px-4 py-2">アライアンス</th>
                  <th className="text-right px-4 py-2 font-semibold">合計</th>
                </tr>
              </thead>
              <tbody>
                {dailyData.filter((d: any) => d.total > 0).map((d: any) => (
                  <tr key={d.date} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-2 font-mono text-xs">{d.date}</td>
                    <td className="px-4 py-2 text-right">{d["au_MNP"] ?? 0}</td>
                    <td className="px-4 py-2 text-right">
                      {(d["au_新規"] ?? 0) + (d["au_U18O60新規"] ?? 0) + (d["au_MNP"] ?? 0) + (d["au_番号移行"] ?? 0) + (d["au_機種変更"] ?? 0)}
                    </td>
                    <td className="px-4 py-2 text-right">{d["uq_MNP"] ?? 0}</td>
                    <td className="px-4 py-2 text-right">
                      {(d["uq_新規"] ?? 0) + (d["uq_U18O60新規"] ?? 0) + (d["uq_MNP"] ?? 0) + (d["uq_番号移行"] ?? 0) + (d["uq_機種変更"] ?? 0)}
                    </td>
                    <td className="px-4 py-2 text-right">{d["alliance"] ?? 0}</td>
                    <td className="px-4 py-2 text-right font-bold">{d.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
