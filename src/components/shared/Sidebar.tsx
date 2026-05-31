"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  BarChart3,
  Settings,
  RefreshCw,
  GitMerge,
  ChevronRight,
  LogOut,
  User,
  Building2,
  Users,
  Store,
  X,
  ArrowLeftRight,
  Globe,
  BarChart2,
  ArrowUpDown,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { StoreSwitchDialog } from "./StoreSwitchDialog";

const navItems = [
  { href: "/", label: "ダッシュボード", icon: LayoutDashboard },
  { href: "/achievements", label: "実績入力", icon: ClipboardList },
  { href: "/monthly", label: "月次集計", icon: BarChart3 },
  { href: "/compare", label: "期間比較", icon: ArrowUpDown },
  { href: "/masters", label: "マスタ管理", icon: Settings },
  { href: "/bulk-update", label: "一括変更", icon: RefreshCw },
  { href: "/master-merge", label: "マスタ統合", icon: GitMerge },
];

const adminItems = [
  { href: "/admin/dashboard", label: "全店舗集計", icon: BarChart2 },
  { href: "/admin/stores", label: "店舗管理", icon: Store },
  { href: "/admin/users", label: "アカウント管理", icon: Users },
];

const ROLE_LABELS: Record<string, string> = {
  STAFF: "スタッフ",
  STORE_ADMIN: "店舗管理者",
  SUPER_ADMIN: "システム管理者",
};

interface SidebarProps {
  onClose?: () => void;
}

export function Sidebar({ onClose }: SidebarProps = {}) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [storeSwitchOpen, setStoreSwitchOpen] = useState(false);

  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isAdmin = user?.role === "STORE_ADMIN" || isSuperAdmin;

  const handleLinkClick = () => {
    onClose?.();
  };

  return (
    <aside className="w-64 lg:w-56 bg-slate-900 text-white flex flex-col h-full shrink-0">
      {/* ヘッダー */}
      <div className="px-4 py-4 border-b border-slate-700 flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="text-sm font-bold leading-tight text-white">実績管理システム</h1>
          <div className="flex items-center gap-1 mt-0.5">
            {user?.activeStoreName ? (
              <>
                <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                <p className="text-xs text-slate-400 truncate">{user.activeStoreName}</p>
              </>
            ) : isSuperAdmin ? (
              <>
                <Globe className="h-3 w-3 text-blue-400 shrink-0" />
                <p className="text-xs text-blue-400">全店舗表示</p>
              </>
            ) : null}
          </div>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 rounded hover:bg-slate-700 text-slate-400 shrink-0">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* ナビ */}
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.href === "/"
            ? pathname === "/"
            : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={handleLinkClick}
              className={cn(
                "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="flex-1">{item.label}</span>
              {isActive && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
            </Link>
          );
        })}

        {isAdmin && (
          <>
            <div className="pt-3 pb-1 px-3">
              <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">管理</p>
            </div>
            {adminItems.map((item) => {
              const Icon = item.icon;
              const isActive = pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleLinkClick}
                  className={cn(
                    "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors",
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {isActive && <ChevronRight className="h-3.5 w-3.5 opacity-60" />}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* 店舗切り替えボタン (管理者のみ) */}
      {isAdmin && (
        <div className="px-3 pb-2 border-t border-slate-700 pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-slate-300 hover:text-white hover:bg-slate-800 text-xs h-9 gap-2"
            onClick={() => setStoreSwitchOpen(true)}
          >
            <ArrowLeftRight className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 text-left">店舗切り替え</span>
            <span className="text-slate-500 text-xs truncate max-w-[80px]">
              {user?.activeStoreName ?? "全店舗"}
            </span>
          </Button>
        </div>
      )}

      {/* ユーザー情報 */}
      <div className="px-3 py-3 border-t border-slate-700 space-y-1">
        <Link
          href="/account"
          onClick={handleLinkClick}
          className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-slate-800 transition-colors"
        >
          <div className="w-7 h-7 bg-slate-600 rounded-full flex items-center justify-center shrink-0">
            <User className="h-3.5 w-3.5 text-slate-300" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-medium text-white truncate">{user?.name ?? "..."}</p>
            <p className="text-xs text-slate-400">{ROLE_LABELS[user?.role ?? ""] ?? user?.role}</p>
          </div>
        </Link>
        <Button
          variant="ghost"
          size="sm"
          className="w-full justify-start text-slate-400 hover:text-white hover:bg-slate-800 text-xs h-8"
          onClick={logout}
        >
          <LogOut className="h-3.5 w-3.5 mr-2" />
          ログアウト
        </Button>
      </div>

      <StoreSwitchDialog open={storeSwitchOpen} onClose={() => setStoreSwitchOpen(false)} />
    </aside>
  );
}
