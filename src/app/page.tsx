"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { formatYearMonth, formatPercent, progressBgColor } from "@/lib/utils";
import { CARRIER_CONFIG, CARRIER_ORDER } from "@/lib/carrier-config";
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { TrendingUp, Users, Target, Smartphone } from "lucide-react";

const ALLIANCE_ITEMS = [
  "au光", "ED光＋", "WiMAX", "eo光", "eo光トスアップ", "auでんき",
  "au PAYカード シルバー", "au PAYカード ゴールド",
];

const now = new Date();

export default function Dashboard() {
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [summary, setSummary] = useState<Record<string, number>>({});
  const [targets, setTargets] = useState<{ categoryCode: string; targetValue: number }[]>([]);
  const [dailyData, setDailyData] = useState<any[]>([]);
  const [staffData, setStaffData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [monthlyRes, dailyRes, staffRes] = await Promise.all([
        fetch(`/api/summary/monthly?year=${year}&month=${month}`).then((r) => r.json()),
        fetch(`/api/summary/daily?year=${year}&month=${month}`).then((r) => r.json()),
        fetch(`/api/summary/staff?year=${year}&month=${month}`).then((r) => r.json()),
      ]);
      setSummary(monthlyRes.summary ?? {});
      setTargets(monthlyRes.targets ?? []);
      setDailyData(dailyRes ?? []);
      setStaffData(staffRes ?? []);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => { load(); }, [load]);

  const getTarget = (code: string) =>
    targets.find((t) => t.categoryCode === code)?.targetValue ?? 0;

  const auTotal = summary["au_総販"] ?? 0;
  const uqTotal = summary["uq_総販"] ?? 0;
  const auTarget = getTarget("au_総販");
  const uqTarget = getTarget("uq_総販");

  const kpiCards = [
    { label: "au 総販", value: auTotal, target: auTarget, color: "bg-orange-500" },
    { label: "UQ 総販", value: uqTotal, target: uqTarget, color: "bg-blue-600" },
    { label: "全社 総販", value: auTotal + uqTotal, target: auTarget + uqTarget, color: "bg-purple-500" },
    { label: "端末販売数", value: summary["端末販売数"] ?? 0, target: 0, color: "bg-slate-500", note: "au / UQ のみ" },
  ];

  // 日別グラフ（直近14日）
  const chartDailyData = dailyData.slice(-14).map((d: any) => ({
    date: d.date.slice(5),
    au: (d["au_MNP"] ?? 0) + (d["au_番号移行"] ?? 0) + (d["au_機種変更"] ?? 0) + (d["au_新規"] ?? 0) + (d["au_U18O60新規"] ?? 0),
    uq: (d["uq_MNP"] ?? 0) + (d["uq_番号移行"] ?? 0) + (d["uq_機種変更"] ?? 0) + (d["uq_新規"] ?? 0) + (d["uq_U18O60新規"] ?? 0),
    合計: d.total ?? 0,
  }));

  // キャリア別構成（実績があるキャリアのみ）
  const pieData = CARRIER_ORDER
    .map((code) => ({
      code,
      name: CARRIER_CONFIG[code].label,
      value: summary[`${code}_総販`] ?? 0,
      chartColor: CARRIER_CONFIG[code].chartColor,
    }))
    .filter((d) => d.value > 0);

  // アライアンス
  const allianceData = ALLIANCE_ITEMS.map((item) => ({
    name: item.length > 8 ? item.slice(0, 8) + "…" : item,
    fullName: item,
    value: summary[`alliance_${item}`] ?? 0,
    target: getTarget(`alliance_${item}`),
  })).filter((d) => d.value > 0 || d.target > 0);

  const years = [2025, 2026, 2027];
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="space-y-4 lg:space-y-6">
      {/* ヘッダー */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-xl lg:text-2xl font-bold text-gray-900">ダッシュボード</h1>
          <p className="text-sm text-gray-500 mt-0.5">{formatYearMonth(year, month)} の実績</p>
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

      {/* KPI カード */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        {kpiCards.map((kpi) => {
          const rate = kpi.target > 0 ? kpi.value / kpi.target : 0;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-4 lg:pt-6 lg:px-6">
                <div className="flex items-start justify-between">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">{kpi.label}</p>
                    <p className="text-2xl lg:text-3xl font-bold mt-1">{kpi.value}</p>
                    {kpi.target > 0 && (
                      <p className="text-xs text-gray-400 mt-0.5">目標: {kpi.target}</p>
                    )}
                    {"note" in kpi && kpi.note && (
                      <p className="text-xs text-gray-400 mt-0.5">{kpi.note}</p>
                    )}
                  </div>
                  <div className={`w-9 h-9 lg:w-10 lg:h-10 rounded-full ${kpi.color} flex items-center justify-center shrink-0`}>
                    <Target className="h-4 w-4 lg:h-5 lg:w-5 text-white" />
                  </div>
                </div>
                {kpi.target > 0 && (
                  <div className="mt-2 lg:mt-3">
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-500">進捗</span>
                      <span className={rate >= 1 ? "text-green-600 font-semibold" : "text-gray-600"}>
                        {formatPercent(rate)}
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 rounded-full h-1.5">
                      <div
                        className={`h-1.5 rounded-full ${progressBgColor(rate)}`}
                        style={{ width: `${Math.min(rate * 100, 100)}%` }}
                      />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6">
        {/* 日別推移グラフ */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              日別推移（直近14日）
            </CardTitle>
          </CardHeader>
          <CardContent>
            {chartDailyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={chartDailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="au" fill={CARRIER_CONFIG.au.chartColor} name="au" stackId="a" />
                  <Bar dataKey="uq" fill={CARRIER_CONFIG.uq.chartColor} name="UQ" stackId="a" />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-gray-400 text-sm">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>

        {/* キャリア別構成比 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">キャリア別構成比</CardTitle>
          </CardHeader>
          <CardContent>
            {pieData.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.code} fill={entry.chartColor} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-gray-400 text-sm">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* スタッフ別ランキング */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4" />
              スタッフ別実績
            </CardTitle>
          </CardHeader>
          <CardContent>
            {staffData.length > 0 ? (
              <div className="space-y-3">
                {staffData.slice(0, 8).map((s: any, i: number) => (
                  <div key={s.staffId} className="flex items-center gap-3">
                    <span className="text-xs font-bold text-gray-400 w-4">{i + 1}</span>
                    <span className="text-sm font-medium w-14 shrink-0">{s.staffName}</span>
                    <div className="flex-1 bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full transition-all"
                        style={{
                          width: `${staffData[0]?.total > 0 ? (s.total / staffData[0].total) * 100 : 0}%`,
                        }}
                      />
                    </div>
                    <span className="text-sm font-bold w-8 text-right">{s.total}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-gray-400 text-sm">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>

        {/* アライアンス進捗 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">アライアンス進捗</CardTitle>
          </CardHeader>
          <CardContent>
            {allianceData.length > 0 ? (
              <div className="space-y-3">
                {allianceData.map((item) => {
                  const rate = item.target > 0 ? item.value / item.target : 0;
                  return (
                    <div key={item.name}>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="text-gray-600">{item.fullName}</span>
                        <span className="font-medium">
                          {item.value}
                          {item.target > 0 && <span className="text-gray-400">/{item.target}</span>}
                        </span>
                      </div>
                      {item.target > 0 && (
                        <div className="w-full bg-gray-100 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${progressBgColor(rate)}`}
                            style={{ width: `${Math.min(rate * 100, 100)}%` }}
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-32 flex items-center justify-center text-gray-400 text-sm">
                データがありません
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* キャリア別詳細 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Smartphone className="h-4 w-4" />
            キャリア別実績詳細
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 sm:grid-cols-3 lg:grid-cols-6 gap-2 lg:gap-4">
            {CARRIER_ORDER.map((code) => {
              const config = CARRIER_CONFIG[code];
              const total = summary[`${code}_総販`] ?? 0;
              const mnp = summary[`${code}_MNP`] ?? 0;
              const newCt = summary[`${code}_新規`] ?? 0;
              const kikan = summary[`${code}_機種変更`] ?? 0;
              return (
                <div key={code} className="rounded-lg border p-3 text-center">
                  <div
                    className="text-xs font-bold mb-2 px-2 py-0.5 rounded-full inline-block text-white"
                    style={{ backgroundColor: config.chartColor }}
                  >
                    {config.label}
                  </div>
                  <div className="text-2xl font-bold">{total}</div>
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
    </div>
  );
}
