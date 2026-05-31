"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Store, Pencil, Check, X } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";

interface StoreItem {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
  createdAt: string;
}

export default function StoresPage() {
  const { toast } = useToast();
  const [stores, setStores] = useState<StoreItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<StoreItem | null>(null);
  const [form, setForm] = useState({ name: "", code: "", password: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/stores");
      if (res.ok) setStores(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditTarget(null);
    setForm({ name: "", code: "", password: "" });
    setDialogOpen(true);
  };

  const openEdit = (store: StoreItem) => {
    setEditTarget(store);
    setForm({ name: store.name, code: store.code, password: "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let res: Response;
      if (editTarget) {
        const body: any = { name: form.name, code: form.code };
        if (form.password) body.password = form.password;
        res = await fetch(`/api/stores/${editTarget.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch("/api/stores", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(form),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "エラー", description: data.error, variant: "destructive" });
        return;
      }
      toast({ title: editTarget ? "店舗を更新しました" : "店舗を追加しました" });
      setDialogOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (store: StoreItem) => {
    const res = await fetch(`/api/stores/${store.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !store.isActive }),
    });
    if (res.ok) {
      toast({ title: store.isActive ? "無効化しました" : "有効化しました" });
      load();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">店舗管理</h1>
          <p className="text-sm text-gray-500">店舗の追加・編集・有効/無効の切り替え</p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4 mr-1" />
          店舗追加
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[400px]">
            <thead>
              <tr className="border-b bg-gray-50 text-xs text-gray-500">
                <th className="text-left px-4 py-3">店舗名</th>
                <th className="text-left px-4 py-3">拠点番号</th>
                <th className="text-center px-4 py-3">状態</th>
                <th className="text-right px-4 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={4} className="text-center py-8 text-gray-400">読み込み中...</td></tr>
              ) : stores.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-8 text-gray-400">店舗がありません</td></tr>
              ) : stores.map((store) => (
                <tr key={store.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 flex items-center gap-2">
                    <Store className="h-4 w-4 text-gray-400" />
                    <span className="font-medium">{store.name}</span>
                  </td>
                  <td className="px-4 py-3 font-mono text-gray-600">{store.code}</td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={store.isActive ? "default" : "secondary"}>
                      {store.isActive ? "有効" : "無効"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(store)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleActive(store)}
                        className={store.isActive ? "text-red-500 hover:text-red-700" : "text-green-600 hover:text-green-800"}
                      >
                        {store.isActive ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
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

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editTarget ? "店舗を編集" : "店舗を追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>店舗名</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="エディオン〇〇店"
              />
            </div>
            <div className="space-y-1">
              <Label>拠点番号</Label>
              <Input
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="KWR"
              />
            </div>
            <div className="space-y-1">
              <Label>{editTarget ? "新しい店舗パスワード（変更する場合のみ）" : "店舗パスワード"}</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={editTarget ? "（空白の場合は変更しません）" : "パスワード"}
                required={!editTarget}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>キャンセル</Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "保存中..." : "保存"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
