"use client";

import { useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Smartphone, Info } from "lucide-react";

export default function RegisterPage() {
  const [form, setForm] = useState({ storeCode: "", name: "" });
  const [storeName, setStoreName] = useState("");
  const [storeLoading, setStoreLoading] = useState(false);
  const [storeError, setStoreError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const lookupStore = async (code: string) => {
    if (code.length < 4) {
      setStoreName("");
      setStoreError("");
      return;
    }
    setStoreLoading(true);
    setStoreError("");
    try {
      const res = await fetch(`/api/stores/by-code?code=${encodeURIComponent(code)}`);
      if (res.ok) {
        const data = await res.json();
        setStoreName(data.name);
        setStoreError("");
      } else {
        setStoreName("");
        setStoreError("拠点コードが見つかりません");
      }
    } catch {
      setStoreName("");
    } finally {
      setStoreLoading(false);
    }
  };

  const handleStoreCodeChange = (value: string) => {
    setForm({ ...form, storeCode: value });
    lookupStore(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeName) {
      setError("有効な拠点コードを入力してください");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "登録に失敗しました");
        return;
      }
      setSuccess(true);
    } catch {
      setError("通信エラーが発生しました");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-sm">
          <Card className="border-0 shadow-2xl">
            <CardContent className="px-6 py-8 text-center space-y-4">
              <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                <span className="text-green-600 text-3xl font-bold">✓</span>
              </div>
              <h2 className="text-lg font-semibold">アカウントを作成しました</h2>
              <p className="text-sm text-gray-500">
                初期パスワードは <span className="font-bold text-gray-800">拠点コード</span> です。<br />
                ログイン後、すぐにパスワードを変更してください。
              </p>
              <Button asChild className="w-full h-11 bg-orange-500 hover:bg-orange-600 text-white">
                <Link href="/login">ログイン画面へ</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center shadow-lg">
              <Smartphone className="w-7 h-7 text-white" />
            </div>
            <div>
              <div className="font-bold text-white text-xl leading-tight">実績管理</div>
              <div className="text-xs text-slate-400">Sales Management System</div>
            </div>
          </div>
        </div>

        <Card className="border-0 shadow-2xl">
          <CardHeader className="pb-2 pt-6 px-6">
            <CardTitle className="text-center text-lg font-semibold text-gray-800">新規アカウント作成</CardTitle>
          </CardHeader>
          <CardContent className="px-6 pb-6">
            <div className="flex gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2.5 mb-4 text-xs text-blue-700">
              <Info className="h-4 w-4 mt-0.5 flex-shrink-0" />
              <span>初期パスワードは拠点コードです。ログイン後にパスワードを変更してください。</span>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="storeCode" className="text-sm font-medium">拠点コード</Label>
                <Input
                  id="storeCode"
                  placeholder="K000000"
                  value={form.storeCode}
                  onChange={(e) => handleStoreCodeChange(e.target.value)}
                  className="h-11 text-base"
                  required
                />
                {storeError && <p className="text-xs text-red-500">{storeError}</p>}
              </div>
              <div className="space-y-1.5">
                <Label className="text-sm font-medium">店舗名</Label>
                <Input
                  value={storeLoading ? "検索中..." : storeName}
                  readOnly
                  className="h-11 text-base bg-gray-50 text-gray-600"
                  placeholder="拠点コードを入力すると自動表示"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="name" className="text-sm font-medium">名前</Label>
                <Input
                  id="name"
                  placeholder="英雄太郎"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="h-11 text-base"
                  required
                />
              </div>

              {error && (
                <div className="text-sm text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                  {error}
                </div>
              )}

              <Button
                type="submit"
                className="w-full h-11 text-base font-medium mt-2 bg-orange-500 hover:bg-orange-600 text-white"
                disabled={loading || !storeName}
              >
                {loading ? "作成中..." : "アカウントを作成"}
              </Button>
            </form>
          </CardContent>
        </Card>

        <p className="text-center mt-4">
          <Link href="/login" className="text-sm text-slate-400 hover:text-white transition-colors">
            ← ログイン画面に戻る
          </Link>
        </p>
      </div>
    </div>
  );
}
