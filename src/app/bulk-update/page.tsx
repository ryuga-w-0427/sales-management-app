"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { RefreshCw, AlertTriangle, RotateCcw } from "lucide-react";
import { formatDate } from "@/lib/utils";

const now = new Date();

export default function BulkUpdatePage() {
  const { toast } = useToast();
  const [masters, setMasters] = useState<Record<string, any[]>>({});
  const [histories, setHistories] = useState<any[]>([]);

  // 条件
  const [condYear, setCondYear] = useState(now.getFullYear());
  const [condMonth, setCondMonth] = useState(now.getMonth() + 1);
  const [condCarrierId, setCondCarrierId] = useState("");
  const [condContractTypeId, setCondContractTypeId] = useState("");
  const [condPlanId, setCondPlanId] = useState("");

  // 更新値
  const [newPlanId, setNewPlanId] = useState("");
  const [newContractTypeId, setNewContractTypeId] = useState("");

  // プレビュー
  const [preview, setPreview] = useState<{ count: number; samples: any[] } | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [title, setTitle] = useState("");

  const loadMasters = useCallback(async () => {
    const [items, hist] = await Promise.all([
      fetch("/api/masters").then((r) => r.json()),
      fetch("/api/bulk-update").then((r) => r.json()),
    ]);
    const map: Record<string, any[]> = {};
    for (const item of items) {
      if (!map[item.category?.code]) map[item.category?.code] = [];
      map[item.category?.code].push(item);
    }
    setMasters(map);
    setHistories(hist);
  }, []);

  useEffect(() => { loadMasters(); }, [loadMasters]);

  const buildCondition = () => ({
    year: condYear,
    month: condMonth,
    carrierId: condCarrierId || undefined,
    contractTypeId: condContractTypeId || undefined,
    planId: condPlanId || undefined,
  });

  const buildValues = () => ({
    planId: newPlanId || undefined,
    contractTypeId: newContractTypeId || undefined,
  });

  const handlePreview = async () => {
    setPreviewing(true);
    try {
      const res = await fetch("/api/bulk-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "preview", condition: buildCondition() }),
      });
      const data = await res.json();
      setPreview(data);
    } finally {
      setPreviewing(false);
    }
  };

  const handleExecute = async () => {
    if (!title.trim()) {
      toast({ title: "タイトルを入力してください", variant: "destructive" });
      return;
    }
    setExecuting(true);
    try {
      const res = await fetch("/api/bulk-update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "execute",
          title,
          condition: buildCondition(),
          values: buildValues(),
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: `${data.affectedCount}件を更新しました` });
        setShowConfirm(false);
        setPreview(null);
        loadMasters();
      } else {
        toast({ title: data.error ?? "エラー", variant: "destructive" });
      }
    } finally {
      setExecuting(false);
    }
  };

  const handleRevert = async (id: string) => {
    const res = await fetch(`/api/bulk-update/${id}`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      toast({ title: `${data.revertedCount}件を取り消しました` });
      loadMasters();
    } else {
      toast({ title: data.error ?? "エラー", variant: "destructive" });
    }
  };

  const carrierName = (masters.carrier ?? []).find((c) => c.id === condCarrierId)?.name ?? "";
  const planCategory =
    carrierName === "au" ? "plan_au" : carrierName === "UQ" ? "plan_uq" : "plan_au";
  const contractCategory =
    carrierName === "au" ? "contract_type_au"
    : carrierName === "UQ" ? "contract_type_uq"
    : "contract_type_au";

  const years = [2025, 2026, 2027];
  const months = Array.from({ length: 12 }, (_, i) => i + 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">一括変更</h1>
        <p className="text-sm text-gray-500">条件に一致する実績を一括で更新します</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 条件設定 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">検索条件</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">年</Label>
                <Select value={String(condYear)} onValueChange={(v) => setCondYear(Number(v))}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {years.map((y) => <SelectItem key={y} value={String(y)}>{y}年</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">月</Label>
                <Select value={String(condMonth)} onValueChange={(v) => setCondMonth(Number(v))}>
                  <SelectTrigger className="h-9"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {months.map((m) => <SelectItem key={m} value={String(m)}>{m}月</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">キャリア（任意）</Label>
              <Select value={condCarrierId} onValueChange={(v) => { setCondCarrierId(v === "_all" ? "" : v); setCondPlanId(""); }}>
                <SelectTrigger className="h-9"><SelectValue placeholder="すべて" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_all">すべて</SelectItem>
                  {(masters.carrier ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">現在のプラン（任意）</Label>
              <Select value={condPlanId} onValueChange={(v) => setCondPlanId(v === "_none" ? "" : v)}>
                <SelectTrigger className="h-9"><SelectValue placeholder="すべて" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">すべて</SelectItem>
                  {(masters[planCategory] ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">現在の契約区分（任意）</Label>
              <Select value={condContractTypeId} onValueChange={(v) => setCondContractTypeId(v === "_none" ? "" : v)}>
                <SelectTrigger className="h-9"><SelectValue placeholder="すべて" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">すべて</SelectItem>
                  {(masters[contractCategory] ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* 更新内容 */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">更新内容</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs">変更後のプラン</Label>
              <Select value={newPlanId} onValueChange={(v) => setNewPlanId(v === "_none" ? "" : v)}>
                <SelectTrigger className="h-9"><SelectValue placeholder="変更しない" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">変更しない</SelectItem>
                  {(masters[planCategory] ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">変更後の契約区分</Label>
              <Select value={newContractTypeId} onValueChange={(v) => setNewContractTypeId(v === "_none" ? "" : v)}>
                <SelectTrigger className="h-9"><SelectValue placeholder="変更しない" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="_none">変更しない</SelectItem>
                  {(masters[contractCategory] ?? []).map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">この変更のタイトル（必須）</Label>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="例: 3月UQトクトク2→トクトク2増量" className="h-9" />
            </div>
            <Button className="w-full" variant="outline" onClick={handlePreview} disabled={previewing}>
              <RefreshCw className="h-4 w-4" />
              {previewing ? "検索中..." : "対象件数を確認"}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* プレビュー結果 */}
      {preview && (
        <Card className={preview.count === 0 ? "border-orange-200" : "border-blue-200"}>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              {preview.count === 0 ? (
                <AlertTriangle className="h-4 w-4 text-orange-500" />
              ) : (
                <RefreshCw className="h-4 w-4 text-blue-500" />
              )}
              検索結果: {preview.count}件
            </CardTitle>
          </CardHeader>
          <CardContent>
            {preview.count === 0 ? (
              <p className="text-sm text-orange-600">対象データが見つかりません。条件を変更してください。</p>
            ) : (
              <>
                <p className="text-sm text-gray-600 mb-3">
                  上位{Math.min(preview.samples.length, 5)}件のサンプル:
                </p>
                <div className="overflow-x-auto mb-4">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b bg-gray-50 text-gray-500">
                        <th className="text-left px-3 py-2">日付</th>
                        <th className="text-left px-3 py-2">キャリア</th>
                        <th className="text-left px-3 py-2">契約区分</th>
                        <th className="text-left px-3 py-2">プラン</th>
                        <th className="text-left px-3 py-2">登録担当</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.samples.map((s: any) => (
                        <tr key={s.id} className="border-b">
                          <td className="px-3 py-2 font-mono">{formatDate(s.date)}</td>
                          <td className="px-3 py-2">{s.carrier?.name ?? ""}</td>
                          <td className="px-3 py-2">{s.contractType?.name ?? ""}</td>
                          <td className="px-3 py-2">{s.plan?.name ?? ""}</td>
                          <td className="px-3 py-2">{s.registerStaff?.name ?? ""}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Button
                  className="w-full"
                  onClick={() => setShowConfirm(true)}
                  disabled={!title.trim() || !newPlanId && !newContractTypeId}
                >
                  {preview.count}件を一括更新する
                </Button>
              </>
            )}
          </CardContent>
        </Card>
      )}

      {/* 更新確認ダイアログ */}
      <AlertDialog open={showConfirm} onOpenChange={(o) => { if (!o) setShowConfirm(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>一括更新の確認</AlertDialogTitle>
            <AlertDialogDescription>
              {preview?.count}件の実績を更新します。この操作は後から取り消せます。
              <br />タイトル: 「{title}」
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction onClick={handleExecute} disabled={executing}>
              {executing ? "実行中..." : "実行する"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 変更履歴 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">一括変更履歴</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="border-b bg-gray-50 text-xs text-gray-500">
                <th className="text-left px-4 py-2">実行日時</th>
                <th className="text-left px-4 py-2">タイトル</th>
                <th className="text-right px-4 py-2">件数</th>
                <th className="text-center px-4 py-2">状態</th>
                <th className="text-right px-4 py-2">操作</th>
              </tr>
            </thead>
            <tbody>
              {histories.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">履歴なし</td></tr>
              ) : (
                histories.map((h: any) => (
                  <tr key={h.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-2 font-mono text-xs">{formatDate(h.executedAt)}</td>
                    <td className="px-4 py-2">{h.title}</td>
                    <td className="px-4 py-2 text-right">{h.affectedCount}件</td>
                    <td className="px-4 py-2 text-center">
                      {h.isReverted ? (
                        <Badge variant="secondary">取消済</Badge>
                      ) : (
                        <Badge variant="success">実行済</Badge>
                      )}
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex justify-end">
                        {!h.isReverted && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-orange-600 hover:text-orange-700 h-8"
                            onClick={() => handleRevert(h.id)}
                          >
                            <RotateCcw className="h-3.5 w-3.5 mr-1" />
                            取り消し
                          </Button>
                        )}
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
    </div>
  );
}
