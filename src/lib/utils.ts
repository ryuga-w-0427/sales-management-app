import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format } from "date-fns";
import { ja } from "date-fns/locale";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDate(date: Date | string, fmt = "yyyy/MM/dd") {
  return format(new Date(date), fmt, { locale: ja });
}

export function formatYearMonth(year: number, month: number) {
  return `${year}年${month}月`;
}

export function toJSTDate(date: Date | string): Date {
  const d = new Date(date);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function parseYearMonth(ym: string): { year: number; month: number } {
  const [year, month] = ym.split("-").map(Number);
  return { year, month };
}

export function currentYearMonth() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

export function progressColor(rate: number): string {
  if (rate >= 1.0) return "text-green-600";
  if (rate >= 0.7) return "text-yellow-600";
  return "text-red-600";
}

export function progressBgColor(rate: number): string {
  if (rate >= 1.0) return "bg-green-500";
  if (rate >= 0.7) return "bg-yellow-500";
  return "bg-red-500";
}

export function formatPercent(value: number): string {
  return `${Math.round(value * 100)}%`;
}
