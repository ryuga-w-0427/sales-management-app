"use client";

import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/components/ui/use-toast";
import { Plus, Pencil, Check, X } from "lucide-react";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter,
} from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";

interface UserItem {
  id: string;
  name: string;
  email: string | null;
  role: string;
  isActive: boolean;
  storeId: string | null;
  store: { id: string; name: string; code: string } | null;
  createdAt: string;
}

interface StoreOption {
  id: string;
  name: string;
  code: string;
}

const ROLE_LABELS: Record<string, string> = {
  STAFF: "スタッフ",
  STORE_ADMIN: "店舗管理者",
  SUPER_ADMIN: "システム管理者",
};

export default function UsersPage() {
  const { user: currentUser } = useAuth();
  const { toast } = useToast();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<UserItem | null>(null);
  const [form, setForm] = useState({ name: "", email: "", role: "STAFF", storeId: "" });
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [usersRes, storesRes] = await Promise.all([
        fetch("/api/users"),
        fetch("/api/stores"),
      ]);
      if (usersRes.ok) setUsers(await usersRes.json());
      if (storesRes.ok) setStores(await storesRes.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const openCreate = () => {
    setEditTarget(null);
    setForm({ name: "", email: "", role: "STAFF", storeId: "" });
    setDialogOpen(true);
  };

  const openEdit = (u: UserItem) => {
    setEditTarget(u);
    setForm({ name: u.name, email: u.email ?? "", role: u.role, storeId: u.storeId ?? "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      let res: Response;
      if (editTarget) {
        const body: any = { name: form.name, email: form.email, role: form.role, storeId: form.storeId || null };
        res = await fetch(`/api/users/${editTarget.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } else {
        res = await fetch("/api/users", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...form, storeId: form.storeId || null }),
        });
      }
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "エラー", description: data.error, variant: "destructive" });
        return;
      }
      toast({ title: editTarget ? "更新しました" : "ユーザーを追加しました" });
      setDialogOpen(false);
      load();
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (u: UserItem) => {
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !u.isActive }),
    });
    if (res.ok) {
      toast({ title: u.isActive ? "無効化しました" : "有効化しました" });
      load();
    }
  };

  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">アカウント管理</h1>
          <p className="text-sm text-gray-500">ユーザーの追加・編集・権限管理</p>
        </div>
        <Button onClick={openCreate} size="sm">
          <Plus className="h-4 w-4 mr-1" />
          ユーザー追加
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-[480px]">
            <thead>
              <tr className="border-b bg-gray-50 text-xs text-gray-500">
                <th className="text-left px-4 py-3">氏名</th>
                <th className="text-left px-4 py-3">所属店舗</th>
                <th className="text-left px-4 py-3">権限</th>
                <th className="text-center px-4 py-3">状態</th>
                <th className="text-right px-4 py-3">操作</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">読み込み中...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-gray-400">ユーザーがありません</td></tr>
              ) : users.map((u) => (
                <tr key={u.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3 text-gray-600">{u.store?.name ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Badge
                      variant={u.role === "SUPER_ADMIN" ? "default" : "outline"}
                      className={u.role === "STORE_ADMIN" ? "border-blue-300 text-blue-700" : ""}
                    >
                      {ROLE_LABELS[u.role] ?? u.role}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <Badge variant={u.isActive ? "default" : "secondary"}>
                      {u.isActive ? "有効" : "無効"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => openEdit(u)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {u.id !== currentUser?.userId && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleActive(u)}
                          className={u.isActive ? "text-red-500 hover:text-red-700" : "text-green-600 hover:text-green-800"}
                        >
                          {u.isActive ? <X className="h-3.5 w-3.5" /> : <Check className="h-3.5 w-3.5" />}
                        </Button>
                      )}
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
            <DialogTitle>{editTarget ? "ユーザーを編集" : "ユーザーを追加"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1">
              <Label>氏名</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="山田 太郎"
              />
            </div>
            <div className="space-y-1">
              <Label>メールアドレス（任意）</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="taro@example.com"
              />
            </div>
            {!editTarget && (
              <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-xs text-blue-700">
                初期パスワードは所属店舗の拠点コードに自動設定されます。ユーザーは初回ログイン後にパスワードを変更する必要があります。
              </div>
            )}
            <div className="space-y-1">
              <Label>権限</Label>
              <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="STAFF">スタッフ</SelectItem>
                  <SelectItem value="STORE_ADMIN">店舗管理者</SelectItem>
                  {isSuperAdmin && <SelectItem value="SUPER_ADMIN">システム管理者</SelectItem>}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>所属店舗</Label>
              <Select value={form.storeId || "none"} onValueChange={(v) => setForm({ ...form, storeId: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="店舗を選択" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">—（なし）</SelectItem>
                  {stores.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name} ({s.code})</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
