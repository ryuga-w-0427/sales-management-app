export interface CarrierConfig {
  label: string;
  className: string;
  chartColor: string;
}

export const CARRIER_CONFIG: Record<string, CarrierConfig> = {
  au: {
    label: "au",
    className: "bg-orange-100 text-orange-700 border-orange-300",
    chartColor: "#f97316",
  },
  uq: {
    label: "UQ",
    className: "bg-blue-100 text-blue-700 border-blue-300",
    chartColor: "#2563eb",
  },
  softbank: {
    label: "SoftBank",
    className: "bg-gray-100 text-gray-700 border-gray-300",
    chartColor: "#6b7280",
  },
  ymobile: {
    label: "Y!mobile",
    className: "bg-red-100 text-red-700 border-red-300",
    chartColor: "#ef4444",
  },
  docomo: {
    label: "docomo",
    className: "bg-red-200 text-red-900 border-red-400",
    chartColor: "#991b1b",
  },
  rakuten: {
    label: "楽天",
    className: "bg-pink-100 text-pink-700 border-pink-300",
    chartColor: "#ec4899",
  },
};

export const CARRIER_ORDER = ["au", "uq", "softbank", "ymobile", "docomo", "rakuten"] as const;

export function getCarrierConfig(code?: string | null): CarrierConfig | undefined {
  if (!code) return undefined;
  return CARRIER_CONFIG[code.toLowerCase()];
}

export function getCarrierChartColor(code?: string | null): string {
  return getCarrierConfig(code)?.chartColor ?? "#888888";
}

export function getCarrierClassName(code?: string | null): string {
  return getCarrierConfig(code)?.className ?? "bg-gray-100 text-gray-600 border-gray-200";
}
