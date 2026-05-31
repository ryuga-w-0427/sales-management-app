"use client";

import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/components/ui/use-toast";
import { User, KeyRound, Building2, AlertTriangle } from "lucide-react";

const ROLE_LABELS: Record<string, string> = {
  STAFF: "スタッフ",
  STORE_ADMIN: "店舗管理者",
  SUPER_ADMIN: "システム管理者",
};

export default function AccountPage() {
  const { user, refresh } = useAuth();
  const { toast } = useToast();
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [pwLoading, setPwLoading] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast({ title: "エラー", description: "新しいパスワードが一致しません", variant: "destructive" });
      return;
    }
    setPwLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "エラー", description: data.error, variant: "destructive" });
        return;
      }
      toast({ title: "パスワードを変更しました" });
      setPwForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      await refresh();
    } finally {
      setPwLoading(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="text-2xl font-bold">アカウント情報</h1>
        <p className="text-sm text-gray-500 mt-1">プロフィールとパスワードの管理</p>
      </div>

      {user.mustChangePassword && (
        <div className="flex gap-3 bg-amber-50 border border-amber-300 rounded-lg px-4 py-3 text-amber-800">
          <AlertTriangle className="h-5 w-5 flex-shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-sm">パスワードの変更が必要です</p>
            <p className="text-xs mt-0.5">初期パスワードのままではほかの機能を使用できません。下のフォームから新しいパスワードを設定してください。</p>
          </div>
        </div>
      )}

      {/* プロフィール */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <User className="h-4 w-4" />
            プロフィール
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">氏名</span>
            <span className="font-medium">{user.name}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500">権限</span>
            <Badge variant="outline">{ROLE_LABELS[user.role] ?? user.role}</Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-500 flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5" />
              現在の店舗
            </span>
            <span className="font-medium">{user.activeStoreName ?? "全店舗"}</span>
          </div>
        </CardContent>
      </Card>

      {/* パスワード変更 */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <KeyRound className="h-4 w-4" />
            パスワード変更
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handlePasswordChange} className="space-y-4">
            <div className="space-y-1">
              <Label>現在のパスワード</Label>
              <Input
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                required
              />
            </div>
            <div className="space-y-1">
              <Label>新しいパスワード</Label>
              <Input
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                required
                minLength={6}
              />
            </div>
            <div className="space-y-1">
              <Label>新しいパスワード（確認）</Label>
              <Input
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                required
              />
            </div>
            <Button type="submit" disabled={pwLoading}>
              {pwLoading ? "変更中..." : "パスワードを変更"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
