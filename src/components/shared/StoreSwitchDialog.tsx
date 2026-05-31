"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Building2, Globe, Lock } from "lucide-react";

interface StoreOption {
  id: string;
  name: string;
  code: string;
  isActive: boolean;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export function StoreSwitchDialog({ open, onClose }: Props) {
  const { user, refresh } = useAuth();
  const router = useRouter();
  const [stores, setStores] = useState<StoreOption[]>([]);
  const [selected, setSelected] = useState<StoreOption | null>(null);
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  useEffect(() => {
    if (!open) return;
    fetch("/api/stores")
      .then((r) => r.json())
      .then((data) => setStores(Array.isArray(data) ? data.filter((s: StoreOption) => s.isActive) : []))
      .catch(() => {});
    setSelected(null);
    setPassword("");
    setError("");
  }, [open]);

  const handleSwitch = async () => {
    if (!selected) return;
    if (!password.trim()) {
      setError("店舗パスワードを入力してください");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/store-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storeId: selected.id, storePassword: password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "切り替えに失敗しました");
        return;
      }
      await refresh();
      onClose();
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleAllStores = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/store-switch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allStores: true }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "切り替えに失敗しました");
        return;
      }
      await refresh();
      onClose();
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            店舗切り替え
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {/* 現在の店舗 */}
          <div className="text-xs text-gray-500 bg-gray-50 rounded-md px-3 py-2">
            現在:{" "}
            <span className="font-medium text-gray-700">
              {user?.activeStoreName ?? "全店舗表示"}
            </span>
          </div>

          {/* 全店舗表示ボタン (SUPER_ADMIN のみ) */}
          {isSuperAdmin && (
            <Button
              variant="outline"
              className="w-full justify-start gap-2 text-sm"
              onClick={handleAllStores}
              disabled={loading}
            >
              <Globe className="h-4 w-4 text-blue-500" />
              全店舗表示
              {!user?.activeStoreName && (
                <Badge variant="secondary" className="ml-auto text-xs">現在</Badge>
              )}
            </Button>
          )}

          {/* 店舗一覧 */}
          <div className="space-y-1.5">
            <Label className="text-xs text-gray-500">切り替え先の店舗</Label>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {stores.map((store) => (
                <button
                  key={store.id}
                  onClick={() => { setSelected(store); setPassword(""); setError(""); }}
                  className={`w-full text-left px-3 py-2.5 rounded-md border text-sm transition-colors ${
                    selected?.id === store.id
                      ? "border-blue-500 bg-blue-50 text-blue-700"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <div className="font-medium">{store.name}</div>
                  <div className="text-xs text-gray-400">{store.code}</div>
                  {store.id === user?.activeStoreId && (
                    <Badge variant="secondary" className="text-xs mt-0.5">現在</Badge>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* パスワード入力 */}
          {selected && (
            <div className="space-y-1.5">
              <Label className="text-xs text-gray-500 flex items-center gap-1">
                <Lock className="h-3 w-3" />
                {selected.name} の店舗パスワード
              </Label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="店舗パスワードを入力"
                className="h-9"
                onKeyDown={(e) => { if (e.key === "Enter") handleSwitch(); }}
                autoFocus
              />
            </div>
          )}

          {error && (
            <p className="text-xs text-red-500 bg-red-50 rounded px-3 py-2">{error}</p>
          )}

          {selected && (
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={onClose}>
                キャンセル
              </Button>
              <Button
                className="flex-1"
                onClick={handleSwitch}
                disabled={loading || !password.trim()}
              >
                {loading ? "切替中..." : "切り替える"}
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
