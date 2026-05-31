"use client";

import { useEffect, useState, useCallback } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Pencil, Trash2, Users, Tag } from "lucide-react";
import { getCarrierChartColor } from "@/lib/carrier-config";

const CAT_CODE_LABELS: Record<string, string> = {
  carrier: "キャリア",
  device_au: "au機種",
  device_uq: "UQ機種",
  payment_au: "au支払い",
  payment_uq: "UQ支払い",
  contract_type_au: "au契約区分",
  contract_type_uq: "UQ契約区分",
  contract_type_sb: "SB/YM契約区分",
  contract_type_dcm: "docomo契約区分",
  contract_type_rktn: "楽天契約区分",
  source_carrier_au: "au移転元",
  source_carrier_uq: "UQ移転元",
  plan_au: "auプラン",
  plan_uq: "UQプラン",
  ponta_pass: "Pontaパス",
  warranty: "保証",
  alliance_product: "アライアンス商材",
  alliance_contract_type: "アライアンス契約区分",
  product_up: "+UP Collection商材",
  swing: "スイング",
};

export default function MastersPage() {
  const { toast } = useToast();
  const [masters, setMasters] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [activeCategory, setActiveCategory] = useState("carrier");
  const [editItem, setEditItem] = useState<any>(null);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [showItemForm, setShowItemForm] = useState(false);
  const [editStaff, setEditStaff] = useState<any>(null);
  const [showStaffForm, setShowStaffForm] = useState(false);
  const [deleteStaffId, setDeleteStaffId] = useState<string | null>(null);
  const [itemName, setItemName] = useState("");
  const [staffName, setStaffName] = useState("");
  const [staffKana, setStaffKana] = useState("");
  const [staffRole, setStaffRole] = useState("staff");

  const loadAll = useCallback(async () => {
    const [items, cats, staff] = await Promise.all([
      fetch("/api/masters").then((r) => r.json()),
      fetch("/api/masters?view=categories").then((r) => r.json()),
      fetch("/api/staff").then((r) => r.json()),
    ]);
    setMasters(items);
    setCategories(cats);
    setStaffList(staff);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const filteredItems = masters.filter(
    (m) => m.category?.code === activeCategory
  );

  const openItemForm = (item?: any) => {
    setEditItem(item ?? null);
    setItemName(item?.name ?? "");
    setShowItemForm(true);
  };

  const saveItem = async () => {
    const catId = categories.find((c) => c.code === activeCategory)?.id;
    if (!catId || !itemName.trim()) return;

    let res;
    if (editItem) {
      res = await fetch(`/api/masters/${editItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: itemName.trim(), isActive: editItem.isActive, sortOrder: editItem.sortOrder }),
      });
    } else {
      res = await fetch("/api/masters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ categoryId: catId, name: itemName.trim(), isActive: true, sortOrder: filteredItems.length }),
      });
    }

    if (res.ok) {
      toast({ title: editItem ? "更新しました" : "追加しました" });
      setShowItemForm(false);
      setEditItem(null);
      loadAll();
    } else {
      const err = await res.json();
      toast({ title: err.error ?? "エラー", variant: "destructive" });
    }
  };

  const toggleItem = async (id: string, isActive: boolean) => {
    await fetch(`/api/masters/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    loadAll();
  };

  const toggleDeviceSales = async (id: string, countsAsDeviceSales: boolean) => {
    await fetch(`/api/masters/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ countsAsDeviceSales }),
    });
    loadAll();
  };

  const deleteItem = async (id: string) => {
    const res = await fetch(`/api/masters/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "削除しました" });
    } else {
      const err = await res.json();
      toast({ title: err.error ?? "削除できません", variant: "destructive" });
    }
    setDeleteItemId(null);
    loadAll();
  };

  const openStaffForm = (staff?: any) => {
    setEditStaff(staff ?? null);
    setStaffName(staff?.name ?? "");
    setStaffKana(staff?.kana ?? "");
    setStaffRole(staff?.role ?? "staff");
    setShowStaffForm(true);
  };

  const saveStaff = async () => {
    if (!staffName.trim()) return;
    let res;
    if (editStaff) {
      res = await fetch(`/api/staff/${editStaff.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: staffName, kana: staffKana, role: staffRole }),
      });
    } else {
      res = await fetch("/api/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: staffName, kana: staffKana, role: staffRole }),
      });
    }
    if (res.ok) {
      toast({ title: editStaff ? "更新しました" : "追加しました" });
      setShowStaffForm(false);
      loadAll();
    }
  };

  const toggleStaff = async (id: string, isActive: boolean) => {
    await fetch(`/api/staff/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive }),
    });
    loadAll();
  };

  const deleteStaff = async (id: string) => {
    const res = await fetch(`/api/staff/${id}`, { method: "DELETE" });
    if (res.ok) {
      toast({ title: "削除しました" });
    } else {
      const err = await res.json();
      toast({ title: err.error ?? "削除できません", variant: "destructive" });
    }
    setDeleteStaffId(null);
    loadAll();
  };

  const catCodes = Object.keys(CAT_CODE_LABELS);
  const showDeviceSales = activeCategory === "carrier";

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">マスタ管理</h1>

      <Tabs defaultValue="items">
        <TabsList>
          <TabsTrigger value="items"><Tag className="h-4 w-4 mr-1" />マスタ項目</TabsTrigger>
          <TabsTrigger value="staff"><Users className="h-4 w-4 mr-1" />スタッフ</TabsTrigger>
        </TabsList>

        {/* マスタ項目タブ */}
        <TabsContent value="items">
          {/* Mobile: Select dropdown */}
          <div className="block lg:hidden mt-2 mb-3">
            <Select value={activeCategory} onValueChange={setActiveCategory}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {catCodes.map((code) => (
                  <SelectItem key={code} value={code}>
                    {CAT_CODE_LABELS[code]}（{masters.filter((m) => m.category?.code === code).length}件）
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-4 mt-2">
            {/* Desktop: カテゴリサイドバー */}
            <div className="hidden lg:block w-52 shrink-0">
              <Card>
                <CardContent className="p-2 space-y-0.5">
                  {catCodes.map((code) => (
                    <button
                      key={code}
                      onClick={() => setActiveCategory(code)}
                      className={`w-full text-left px-3 py-2 rounded text-sm transition-colors ${
                        activeCategory === code
                          ? "bg-blue-100 text-blue-800 font-medium"
                          : "hover:bg-gray-100 text-gray-700"
                      }`}
                    >
                      {CAT_CODE_LABELS[code]}
                      <span className="ml-1 text-xs text-gray-400">
                        ({masters.filter((m) => m.category?.code === code).length})
                      </span>
                    </button>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* アイテム一覧 */}
            <div className="flex-1 min-w-0">
              <Card>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      {CAT_CODE_LABELS[activeCategory]} ({filteredItems.length}件)
                    </CardTitle>
                    <Button size="sm" onClick={() => openItemForm()}>
                      <Plus className="h-4 w-4" />追加
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                  <table className="w-full text-sm min-w-[360px]">
                    <thead>
                      <tr className="border-b bg-gray-50 text-xs text-gray-500">
                        <th className="text-left px-4 py-2">名称</th>
                        <th className="text-left px-4 py-2 hidden sm:table-cell">旧名称履歴</th>
                        {showDeviceSales && <th className="text-center px-4 py-2">端末販売</th>}
                        <th className="text-center px-4 py-2">有効</th>
                        <th className="text-right px-4 py-2">操作</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredItems.length === 0 ? (
                        <tr><td colSpan={showDeviceSales ? 5 : 4} className="text-center py-8 text-gray-400">データなし</td></tr>
                      ) : (
                        filteredItems.map((item: any) => {
                          const oldNames = JSON.parse(item.oldNames ?? "[]") as string[];
                          return (
                            <tr key={item.id} className={`border-b hover:bg-gray-50 ${!item.isActive ? "opacity-50" : ""}`}>
                              <td className="px-4 py-2.5 font-medium">
                                {showDeviceSales && item.code && (
                                  <span
                                    className="inline-block w-2.5 h-2.5 rounded-full mr-2 align-middle"
                                    style={{ backgroundColor: getCarrierChartColor(item.code) }}
                                  />
                                )}
                                {item.name}
                              </td>
                              <td className="px-4 py-2.5 hidden sm:table-cell">
                                {oldNames.length > 0 && (
                                  <div className="flex flex-wrap gap-1">
                                    {oldNames.slice(0, 3).map((n, i) => (
                                      <span key={i} className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">
                                        {n}
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </td>
                              {showDeviceSales && (
                                <td className="px-4 py-2.5 text-center">
                                  <Switch
                                    checked={item.countsAsDeviceSales ?? false}
                                    onCheckedChange={(v) => toggleDeviceSales(item.id, v)}
                                  />
                                </td>
                              )}
                              <td className="px-4 py-2.5 text-center">
                                <Switch
                                  checked={item.isActive}
                                  onCheckedChange={(v) => toggleItem(item.id, v)}
                                />
                              </td>
                              <td className="px-4 py-2.5">
                                <div className="flex justify-end gap-1">
                                  <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openItemForm(item)}>
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-500"
                                    onClick={() => setDeleteItemId(item.id)}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* スタッフタブ */}
        <TabsContent value="staff">
          <Card className="mt-2">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-base">スタッフ一覧 ({staffList.length}名)</CardTitle>
                <Button size="sm" onClick={() => openStaffForm()}>
                  <Plus className="h-4 w-4" />追加
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[360px]">
                <thead>
                  <tr className="border-b bg-gray-50 text-xs text-gray-500">
                    <th className="text-left px-4 py-2">名前</th>
                    <th className="text-left px-4 py-2">かな</th>
                    <th className="text-left px-4 py-2">役割</th>
                    <th className="text-center px-4 py-2">有効</th>
                    <th className="text-right px-4 py-2">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {staffList.map((s: any) => (
                    <tr key={s.id} className={`border-b hover:bg-gray-50 ${!s.isActive ? "opacity-50" : ""}`}>
                      <td className="px-4 py-2.5 font-medium">{s.name}</td>
                      <td className="px-4 py-2.5 text-gray-500">{s.kana ?? ""}</td>
                      <td className="px-4 py-2.5">
                        <Badge variant="outline" className="text-xs">
                          {s.role === "staff" ? "スタッフ" : s.role === "parttime" ? "増員" : s.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 text-center">
                        <Switch checked={s.isActive} onCheckedChange={(v) => toggleStaff(s.id, v)} />
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openStaffForm(s)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-red-500"
                            onClick={() => setDeleteStaffId(s.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* マスタ項目フォーム */}
      <Dialog open={showItemForm} onOpenChange={(o) => { if (!o) setShowItemForm(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editItem ? "項目を編集" : "項目を追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>名称</Label>
              <Input value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="名称を入力" />
            </div>
            {editItem && JSON.parse(editItem.oldNames ?? "[]").length > 0 && (
              <div className="text-xs text-gray-500">
                <p className="font-medium mb-1">名称変更履歴:</p>
                <div className="flex flex-wrap gap-1">
                  {(JSON.parse(editItem.oldNames) as string[]).map((n, i) => (
                    <span key={i} className="bg-gray-100 px-1.5 py-0.5 rounded">{n}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowItemForm(false)}>キャンセル</Button>
            <Button onClick={saveItem} disabled={!itemName.trim()}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* スタッフフォーム */}
      <Dialog open={showStaffForm} onOpenChange={(o) => { if (!o) setShowStaffForm(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editStaff ? "スタッフを編集" : "スタッフを追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1">
              <Label>名前</Label>
              <Input value={staffName} onChange={(e) => setStaffName(e.target.value)} placeholder="例: 渡邊" />
            </div>
            <div className="space-y-1">
              <Label>よみがな</Label>
              <Input value={staffKana} onChange={(e) => setStaffKana(e.target.value)} placeholder="例: ワタナベ" />
            </div>
            <div className="space-y-1">
              <Label>役割</Label>
              <Select value={staffRole} onValueChange={setStaffRole}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="staff">スタッフ</SelectItem>
                  <SelectItem value="parttime">増員</SelectItem>
                  <SelectItem value="manager">マネージャー</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowStaffForm(false)}>キャンセル</Button>
            <Button onClick={saveStaff} disabled={!staffName.trim()}>保存</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 削除確認 */}
      <AlertDialog open={!!deleteItemId} onOpenChange={(o) => { if (!o) setDeleteItemId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>マスタを削除</AlertDialogTitle>
            <AlertDialogDescription>実績に使用されている場合は削除できません（無効化を使用）。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => deleteItemId && deleteItem(deleteItemId)}>削除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={!!deleteStaffId} onOpenChange={(o) => { if (!o) setDeleteStaffId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>スタッフを削除</AlertDialogTitle>
            <AlertDialogDescription>実績に使用されているスタッフは削除できません。</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>キャンセル</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={() => deleteStaffId && deleteStaff(deleteStaffId)}>削除</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
