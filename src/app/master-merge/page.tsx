"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useToast } from "@/components/ui/use-toast";
import { GitMerge, ArrowRight } from "lucide-react";

const CAT_CODE_LABELS: Record<string, string> = {
  carrier: "キャリア", device_au: "au機種", device_uq: "UQ機種",
  plan_au: "auプラン", plan_uq: "UQプラン",
  contract_type_au: "au契約区分", contract_type_uq: "UQ契約区分",
  warranty: "保証", alliance_product: "アライアンス商材",
  product_up: "+UP Collection商材",
};

export default function MasterMergePage() {
  const { toast } = useToast();
  const [masters, setMasters] = useState<Record<string, any[]>>({});
  const [categories, setCategories] = useState<any[]>([]);
  const [mergeHistories, setMergeHistories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("");
  const [sourceId, setSourceId] = useState("");
  const [targetId, setTargetId] = useState("");
  const [showConfirm, setShowConfirm] = useState(false);
  const [merging, setMerging] = useState(false);

  const load = useCallback(async () => {
    const [items, cats] = await Promise.all([
      fetch("/api/masters").then((r) => r.json()),
      fetch("/api/masters?view=categories").then((r) => r.json()),
    ]);
    const map: Record<string, any[]> = {};
    for (const item of items) {
      const code = item.category?.code;
      if (!map[code]) map[code] = [];
      map[code].push(item);
    }
    setMasters(map);
    setCategories(cats.filter((c: any) => CAT_CODE_LABELS[c.code]));

    // TODO: マスタ統合履歴APIを追加する場合はここで取得
  }, []);

  useEffect(() => { load(); }, [load]);

  const items = selectedCategory ? (masters[selectedCategory] ?? []) : [];
  const sourceItem = items.find((i) => i.id === sourceId);
  const targetItem = items.find((i) => i.id === targetId);

  const handleMerge = async () => {
    setMerging(true);
    try {
      const res = await fetch("/api/masters/merge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId, targetId }),
      });
      const data = await res.json();
      if (res.ok) {
        toast({ title: `統合完了: ${data.movedCount}件の実績を「${data.targetName}」に移行しました` });
        setShowConfirm(false);
        setSourceId("");
        setTargetId("");
        load();
      } else {
        toast({ title: data.error ?? "エラー", variant: "destructive" });
      }
    } finally {
      setMerging(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">マスタ統合</h1>
        <p className="text-sm text-gray-500">重複したマスタを統合し、過去実績も一括で付け替えます</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <GitMerge className="h-4 w-4" />
            マスタ統合設定
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1">
            <Label className="text-xs text-gray-600">カテゴリを選択</Label>
            <Select
              value={selectedCategory}
              onValueChange={(v) => { setSelectedCategory(v); setSourceId(""); setTargetId(""); }}
            >
              <SelectTrigger>
                <SelectValue placeholder="カテゴリを選択..." />
              </SelectTrigger>
              <SelectContent>
                {categories.map((cat: any) => (
                  <SelectItem key={cat.code} value={cat.code}>
                    {CAT_CODE_LABELS[cat.code] ?? cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {selectedCategory && (
            <>
              <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-4 items-center">
                <div className="space-y-2">
                  <Label className="text-xs text-gray-600">統合元（削除・無効化されるマスタ）</Label>
                  <Select value={sourceId} onValueChange={setSourceId}>
                    <SelectTrigger>
                      <SelectValue placeholder="選択..." />
                    </SelectTrigger>
                    <SelectContent>
                      {items.filter((i) => i.id !== targetId).map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                          {!item.isActive && <span className="ml-1 text-xs text-gray-400">(無効)</span>}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {sourceItem && (
                    <div className="p-3 rounded-lg border border-red-100 bg-red-50">
                      <p className="text-sm font-medium text-red-800">{sourceItem.name}</p>
                      {JSON.parse(sourceItem.oldNames ?? "[]").length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {(JSON.parse(sourceItem.oldNames) as string[]).map((n, i) => (
                            <span key={i} className="text-xs bg-red-100 text-red-600 px-1 rounded">{n}</span>
                          ))}
                        </div>
                      )}
                      <Badge variant="destructive" className="mt-1 text-xs">統合後に無効化</Badge>
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center gap-1 text-gray-400 pt-6">
                  <ArrowRight className="h-6 w-6" />
                  <span className="text-xs">統合</span>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs text-gray-600">統合先（残すマスタ）</Label>
                  <Select value={targetId} onValueChange={setTargetId}>
                    <SelectTrigger>
                      <SelectValue placeholder="選択..." />
                    </SelectTrigger>
                    <SelectContent>
                      {items.filter((i) => i.id !== sourceId).map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {item.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {targetItem && (
                    <div className="p-3 rounded-lg border border-green-100 bg-green-50">
                      <p className="text-sm font-medium text-green-800">{targetItem.name}</p>
                      <Badge variant="success" className="mt-1 text-xs">このマスタに統合</Badge>
                    </div>
                  )}
                </div>
              </div>

              {sourceId && targetId && sourceId !== targetId && (
                <div className="p-4 rounded-lg border border-blue-100 bg-blue-50">
                  <p className="text-sm text-blue-800">
                    「<strong>{sourceItem?.name}</strong>」に紐づく実績データをすべて
                    「<strong>{targetItem?.name}</strong>」に移行し、
                    統合元マスタを無効化します。
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    ※ 統合元の旧名称履歴は統合先に引き継がれます
                  </p>
                </div>
              )}

              <Button
                className="w-full"
                disabled={!sourceId || !targetId || sourceId === targetId}
                onClick={() => setShowConfirm(true)}
              >
                <GitMerge className="h-4 w-4" />
                統合を実行する
              </Button>
            </>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={showConfirm} onOpenChange={(o) => { if (!o) setShowConfirm(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>マスタ統合の確認</AlertDialogTitle>
            <AlertDialogDescription>
              「{sourceItem?.name}」を「{targetItem?.name}」に統合します。<br />
              統合元に紐づく実績データはすべて統合先に移行されます。<br />
              この操作は元に戻すことができません。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction onClick={handleMerge} disabled={merging}>
              {merging ? "統合中..." : "統合する"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
