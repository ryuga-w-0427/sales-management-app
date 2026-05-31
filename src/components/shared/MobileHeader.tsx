"use client";

import { Menu, Building2, LogOut, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import Link from "next/link";

interface Props {
  onMenuClick: () => void;
}

export function MobileHeader({ onMenuClick }: Props) {
  const { user, logout } = useAuth();

  return (
    <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-slate-900 text-white shrink-0 border-b border-slate-700">
      <button
        onClick={onMenuClick}
        className="p-1.5 rounded-md hover:bg-slate-700 transition-colors"
        aria-label="メニューを開く"
      >
        <Menu className="h-5 w-5" />
      </button>

      <div className="flex items-center gap-2">
        <div className="w-6 h-6 bg-orange-500 rounded flex items-center justify-center">
          <Smartphone className="w-3.5 h-3.5 text-white" />
        </div>
        {user?.activeStoreName ? (
          <span className="text-sm font-medium text-white truncate max-w-[150px]">
            {user.activeStoreName}
          </span>
        ) : (
          <span className="text-sm font-medium text-white">実績管理</span>
        )}
      </div>

      <div className="flex items-center gap-1">
        <Link href="/account">
          <button className="p-1.5 rounded-md hover:bg-slate-700 transition-colors text-slate-300 text-xs">
            {user?.name ?? ""}
          </button>
        </Link>
        <button
          onClick={logout}
          className="p-1.5 rounded-md hover:bg-slate-700 transition-colors"
          aria-label="ログアウト"
        >
          <LogOut className="h-4 w-4 text-slate-400" />
        </button>
      </div>
    </header>
  );
}
