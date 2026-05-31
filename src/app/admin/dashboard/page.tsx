"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/contexts/AuthContext";
import { useRouter } from "next/navigation";
import { CARRIER_CONFIG, CARRIER_ORDER } from "@/lib/carrier-config";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { Globe, Building2, TrendingUp, Smartphone, Star } from "lucide-react";

interface StoreSummary {
  storeId: string;
  storeName: string;
  storeCode: string;
  summary: Record<string, number>;
}

const now = new Date();

const ALLIANCE_ITEMS = [
  "au光", "ED光＋", "WiMAX", "eo光", "eo光トスアップ",
  "auでんき", "au PAYカード シルバー", "au PAYカード ゴールド",
];

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [stores, setStores] = useState<StoreSummary[]>([]);
  const [total, setTotal] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  // 権限チェック
  useEffect(() => {
    if (user && user.role !== "SUPER_ADMIN" && user.role !== "STORE_ADMIN") {
      router.push("/");
    }
  }, [user, router]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/summary/all-stores?year=${year}&month=${month}`);
      const data = await res.json();
      setStores(data.stores ?? []);
      setTotal(data.total ?? {});
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { load(); }, [load]);

  const years = [2025, 2026, 2027];
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  // 店舗別総販ランキング
  const ranking = [...stores]
    .map((s) => ({
      ...s,
      totalCount: (s.summary["au_総販"] ?? 0) + (s.summary["uq_総販"] ?? 0),
      deviceSales: s.summary["端末販売数"] ?? 0,
      allianceTotal: s.summary["alliance_total"] ?? 0,
      point: s.summary["total_point"] ?? 0,
    }))
    .sort((a, b) => b.totalCount - a.totalCount);

  // グラフ用データ
  const chartData = ranking.map((s) => ({
    name: s.storeName.replace("エディオン", "").trim(),
    au: s.summary["au_総販"] ?? 0,
    UQ: s.summary["uq_総販"] ?? 0,
    合計: s.totalCount,
  }));

  // 全体KPI
  const totalAu = total["au_総販"] ?? 0;
  const totalUq = total["uq_総販"] ?? 0;
  const totalAll = totalAu + totalUq;
  const totalDevice = total["端末販売数"] ?? 0;
  const totalAlliance = total["alliance_total"] ?? 0;
  const totalPoint = total["total_point"] ?? 0;

  const kpiCards = [
    { label: "全店舗 総販", value: totalAll, color: "bg-purple-500", icon: TrendingUp },
    { label: "au 合計", value: totalAu, color: "bg-orange-500", icon: TrendingUp },
    { label: "UQ 合計", value: totalUq, color: "bg-blue-600", icon: TrendingUp },
    { label: "端末販売数", value: totalDevice, color: "bg-slate-500", icon: Smartphone },
    { label: "アライアンス合計", value: totalAlliance, color: "bg-green-500", icon: TrendingUp },
    { label: "合計ポイント", value: totalPoint, color: "bg-yellow-500", icon: Star },
  ];

  if (user && user.role !== "SUPER_ADMIN" && user.role !== "STORE_ADMIN") {
    return null;
  }

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* ヘッダー */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold flex items-center gap-2">
            <Globe className="h-6 w-6 text-blue-500" />
            全店舗集計ダッシュボード
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {year}年{month}月 — {stores.length}店舗
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-24 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {years.map((y) => <SelectItem key={y} value={String(y)}>{y}年</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(month)} onValueChange={(v) => setMonth(Number(v))}>
            <SelectTrigger className="w-20 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              {months.map((m) => <SelectItem key={m} value={String(m)}>{m}月</SelectItem>)}
            </SelectContent>
          </Select>
          <Button variant="outline" size="sm" onClick={load} disabled={loading}>
            {loading ? "更新中..." : "更新"}
          </Button>
        </div>
      </div>

      {/* 全体KPI */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {kpiCards.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-gray-500 leading-tight">{kpi.label}</p>
                    <p className="text-2xl font-bold mt-1">{kpi.value}</p>
                  </div>
                  <div className={`w-8 h-8 rounded-full ${kpi.color} flex items-center justify-center shrink-0`}>
                    <Icon className="h-4 w-4 text-white" />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* 店舗別グラフ */}
      {chartData.length > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">店舗別実績（au / UQ）</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="au" fill={CARRIER_CONFIG.au.chartColor} name="au" stackId="a" />
                <Bar dataKey="UQ" fill={CARRIER_CONFIG.uq.chartColor} name="UQ" stackId="a" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* 店舗別ランキングテーブル */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            店舗別実績ランキング
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[640px]">
              <thead>
                <tr className="border-b bg-gray-50 text-xs text-gray-500">
                  <th className="text-center px-3 py-2 w-10">#</th>
                  <th className="text-left px-4 py-2">店舗名</th>
                  <th className="text-right px-4 py-2">総販</th>
                  <th className="text-right px-4 py-2">au</th>
                  <th className="text-right px-4 py-2">UQ</th>
                  {CARRIER_ORDER.slice(2).map((code) => (
                    <th key={code} className="text-right px-3 py-2 hidden lg:table-cell">
                      {CARRIER_CONFIG[code].label}
                    </th>
                  ))}
                  <th className="text-right px-4 py-2">端末</th>
                  <th className="text-right px-4 py-2">AL</th>
                  <th className="text-right px-4 py-2">PT</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={10} className="text-center py-8 text-gray-400">読み込み中...</td></tr>
                ) : ranking.length === 0 ? (
                  <tr><td colSpan={10} className="text-center py-8 text-gray-400">データがありません</td></tr>
                ) : (
                  ranking.map((s, i) => (
                    <tr key={s.storeId} className="border-b hover:bg-gray-50">
                      <td className="px-3 py-3 text-center">
                        {i === 0 ? (
                          <span className="text-yellow-500 font-bold">1</span>
                        ) : (
                          <span className="text-gray-400 text-xs">{i + 1}</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-sm">{s.storeName}</div>
                        <div className="text-xs text-gray-400">{s.storeCode}</div>
                      </td>
                      <td className="px-4 py-3 text-right font-bold">{s.totalCount}</td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-orange-600 font-medium">
                          {s.summary["au_総販"] ?? 0}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="text-blue-600 font-medium">
                          {s.summary["uq_総販"] ?? 0}
                        </span>
                      </td>
                      {CARRIER_ORDER.slice(2).map((code) => (
                        <td key={code} className="px-3 py-3 text-right text-gray-500 hidden lg:table-cell">
                          {s.summary[`${code}_総販`] ?? 0}
                        </td>
                      ))}
                      <td className="px-4 py-3 text-right text-gray-600">{s.deviceSales}</td>
                      <td className="px-4 py-3 text-right text-gray-600">{s.allianceTotal}</td>
                      <td className="px-4 py-3 text-right text-gray-600">
                        {s.point > 0 ? s.point.toFixed(1) : "0"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {ranking.length > 1 && (
                <tfoot>
                  <tr className="bg-gray-50 border-t-2">
                    <td className="px-3 py-2" />
                    <td className="px-4 py-2 font-bold text-sm text-gray-600">合計</td>
                    <td className="px-4 py-2 text-right font-bold">{totalAll}</td>
                    <td className="px-4 py-2 text-right font-bold text-orange-600">{totalAu}</td>
                    <td className="px-4 py-2 text-right font-bold text-blue-600">{totalUq}</td>
                    {CARRIER_ORDER.slice(2).map((code) => (
                      <td key={code} className="px-3 py-2 text-right font-medium text-gray-600 hidden lg:table-cell">
                        {total[`${code}_総販`] ?? 0}
                      </td>
                    ))}
                    <td className="px-4 py-2 text-right font-medium">{totalDevice}</td>
                    <td className="px-4 py-2 text-right font-medium">{totalAlliance}</td>
                    <td className="px-4 py-2 text-right font-medium">
                      {totalPoint > 0 ? totalPoint.toFixed(1) : "0"}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </CardContent>
      </Card>

      {/* キャリア別合計 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">全店舗キャリア別集計</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-6 gap-2 lg:gap-4">
            {CARRIER_ORDER.map((code) => {
              const config = CARRIER_CONFIG[code];
              const carrierTotal = total[`${code}_総販`] ?? 0;
              const mnp = total[`${code}_MNP`] ?? 0;
              const newCt = total[`${code}_新規`] ?? 0;
              const kikan = total[`${code}_機種変更`] ?? 0;
              return (
                <div key={code} className="rounded-lg border p-3 text-center">
                  <div
                    className="text-xs font-bold mb-2 px-2 py-0.5 rounded-full inline-block text-white"
                    style={{ backgroundColor: config.chartColor }}
                  >
                    {config.label}
                  </div>
                  <div className="text-2xl font-bold">{carrierTotal}</div>
                  <div className="text-xs text-gray-500 mt-1 space-y-0.5">
                    <div>MNP: {mnp}</div>
                    <div>新規: {newCt}</div>
                    <div>機変: {kikan}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* アライアンス合計 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">全店舗アライアンス集計</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2">
            {ALLIANCE_ITEMS.map((item) => {
              const val = total[`alliance_${item}`] ?? 0;
              return (
                <div key={item} className="border rounded-md px-3 py-2 flex justify-between items-center">
                  <span className="text-sm text-gray-600 truncate">{item}</span>
                  <span className="font-bold text-sm ml-2 shrink-0">{val}</span>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
