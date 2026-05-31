"use client";

import { useEffect, useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Pencil, Trash2, Search, Filter } from "lucide-react";
import { formatDate } from "@/lib/utils";
import { AchievementForm } from "@/components/achievements/AchievementForm";

const RECORD_TYPE_LABELS: Record<string, string> = {
  MOBILE: "キャリア契約",
  ALLIANCE: "アライアンス",
  PRODUCT: "+UP商材",
};

const RECORD_TYPE_COLORS: Record<string, "default" | "secondary" | "success"> = {
  MOBILE: "default",
  ALLIANCE: "success",
  PRODUCT: "secondary",
};

export default function AchievementsPage() {
  const { toast } = useToast();
  const [achievements, setAchievements] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editTarget, setEditTarget] = useState<any>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  // フィルタ
  const now = new Date();
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1);
  const [filterDate, setFilterDate] = useState("");
  const [filterStaff, setFilterStaff] = useState("");
  const [filterCarrier, setFilterCarrier] = useState("");
  const [filterType, setFilterType] = useState("");

  const [staffList, setStaffList] = useState<any[]>([]);
  const [carrierList, setCarrierList] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([
      fetch("/api/staff").then((r) => r.json()),
      fetch("/api/masters?view=categories").then((r) => r.json()),
    ]).then(([staff]) => {
      setStaffList(staff);
    });
    fetch("/api/masters?view=categories")
      .then((r) => r.json())
      .then(() => {
        fetch("/api/achievements?year=2020&month=1&pageSize=0") // get carriers
          .catch(() => {});
      });
    // Load carriers
    fetch("/api/masters")
      .then((r) => r.json())
      .then((items: any[]) => {
        setCarrierList(items.filter((i: any) => i.category?.code === "carrier"));
      });
  }, []);

  const loadAchievements = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterDate) {
        params.set("date", filterDate);
      } else {
        params.set("year", String(filterYear));
        params.set("month", String(filterMonth));
      }
      if (filterStaff) params.set("registerStaffId", filterStaff);
      if (filterCarrier) params.set("carrierId", filterCarrier);
      if (filterType) params.set("recordType", filterType);
      params.set("page", String(page));
      params.set("pageSize", "50");

      const res = await fetch(`/api/achievements?${params}`);
      const data = await res.json();
      setAchievements(data.items ?? []);
      setTotal(data.total ?? 0);
    } finally {
      setLoading(false);
    }
  }, [filterYear, filterMonth, filterDate, filterStaff, filterCarrier, filterType, page]);

  useEffect(() => { loadAchievements(); }, [loadAchievements]);

  const handleDelete = async (id: string) => {
    const res = await fetch(`/api/achievements/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "削除しました" });
      loadAchievements();
    } else {
      toast({ title: "削除に失敗しました", variant: "destructive" });
    }
    setDeleteTarget(null);
  };

  const handleFormSuccess = () => {
    setShowForm(false);
    setEditTarget(null);
    loadAchievements();
    toast({ title: editTarget ? "更新しました" : "登録しました" });
  };

  const years = [2025, 2026, 2027];
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">実績入力</h1>
          <p className="text-sm text-gray-500">1件1レコードで実績を管理します</p>
        </div>
        <Button onClick={() => { setEditTarget(null); setShowForm(true); }} className="sm:w-auto w-full">
          <Plus className="h-4 w-4" />
          新規登録
        </Button>
      </div>

      {/* フィルタ */}
      <Card>
        <CardContent className="pt-4 pb-4">
          <div className="flex flex-wrap gap-2 items-end">
            <div className="flex items-center gap-1">
              <Select value={String(filterYear)} onValueChange={(v) => { setFilterYear(Number(v)); setPage(1); }}>
                <SelectTrigger className="w-24 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map((y) => <SelectItem key={y} value={String(y)}>{y}年</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={String(filterMonth)} onValueChange={(v) => { setFilterMonth(Number(v)); setPage(1); }}>
                <SelectTrigger className="w-20 h-9">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {months.map((m) => <SelectItem key={m} value={String(m)}>{m}月</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Input
              type="date"
              value={filterDate}
              onChange={(e) => { setFilterDate(e.target.value); setPage(1); }}
              className="w-40 h-9"
              placeholder="日付絞込"
            />
            <Select value={filterCarrier} onValueChange={(v) => { setFilterCarrier(v === "_all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-32 h-9">
                <SelectValue placeholder="キャリア" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">全キャリア</SelectItem>
                {carrierList.map((c: any) => (
                  <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterType} onValueChange={(v) => { setFilterType(v === "_all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue placeholder="実績タイプ" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">全タイプ</SelectItem>
                <SelectItem value="MOBILE">キャリア契約</SelectItem>
                <SelectItem value="ALLIANCE">アライアンス</SelectItem>
                <SelectItem value="PRODUCT">+UP商材</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterStaff} onValueChange={(v) => { setFilterStaff(v === "_all" ? "" : v); setPage(1); }}>
              <SelectTrigger className="w-28 h-9">
                <SelectValue placeholder="登録担当" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="_all">全スタッフ</SelectItem>
                {staffList.map((s: any) => (
                  <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setFilterDate(""); setFilterCarrier(""); setFilterType(""); setFilterStaff(""); setPage(1); }}
            >
              クリア
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 件数 */}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>全 {total} 件</span>
        {total > 50 && (
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>前へ</Button>
            <span>{page} / {Math.ceil(total / 50)}</span>
            <Button variant="outline" size="sm" disabled={page >= Math.ceil(total / 50)} onClick={() => setPage(p => p + 1)}>次へ</Button>
          </div>
        )}
      </div>

      {/* テーブル */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">日付</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">タイプ</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">キャリア/商材</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">契約区分</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">機種/プラン</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">登録担当</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">保証</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">PT</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">操作</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-gray-400">読み込み中...</td>
                  </tr>
                ) : achievements.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-gray-400">
                      データがありません
                    </td>
                  </tr>
                ) : (
                  achievements.map((a: any) => (
                    <tr key={a.id} className="border-b hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap font-mono text-xs">
                        {formatDate(a.date)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={RECORD_TYPE_COLORS[a.recordType] ?? "outline"} className="text-xs">
                          {RECORD_TYPE_LABELS[a.recordType] ?? a.recordType}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 font-medium">
                        {a.recordType === "MOBILE" && a.carrier?.name}
                        {a.recordType === "ALLIANCE" && a.allianceProduct?.name}
                        {a.recordType === "PRODUCT" && a.product?.name}
                      </td>
                      <td className="px-4 py-3 text-gray-600">
                        {a.contractType?.name ?? a.allianceContractType?.name ?? ""}
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-600">
                        <div>{a.device?.name ?? ""}</div>
                        <div className="text-gray-400">{a.plan?.name ?? ""}</div>
                      </td>
                      <td className="px-4 py-3">{a.registerStaff?.name ?? ""}</td>
                      <td className="px-4 py-3 text-xs text-gray-600">{a.warranty?.name ?? ""}</td>
                      <td className="px-4 py-3 text-right">{a.point ?? ""}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => { setEditTarget(a); setShowForm(true); }}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500 hover:text-red-600"
                            onClick={() => setDeleteTarget(a.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* 入力フォーム */}
      <Dialog open={showForm} onOpenChange={(o) => { if (!o) { setShowForm(false); setEditTarget(null); } }}>
        <DialogContent className="max-w-2xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editTarget ? "実績を編集" : "実績を登録"}</DialogTitle>
          </DialogHeader>
          <AchievementForm
            initialData={editTarget}
            onSuccess={handleFormSuccess}
            onCancel={() => { setShowForm(false); setEditTarget(null); }}
          />
        </DialogContent>
      </Dialog>

      {/* 削除確認 */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => { if (!o) setDeleteTarget(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>実績を削除</AlertDialogTitle>
            <AlertDialogDescription>この操作は取り消せません。削除してよろしいですか？</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => deleteTarget && handleDelete(deleteTarget)}
            >
              削除する
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
