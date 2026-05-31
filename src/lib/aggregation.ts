export function isDeviceSalesTarget(achievement: {
  carrier?: { countsAsDeviceSales: boolean } | null;
  deviceId?: string | null;
}): boolean {
  return !!achievement.carrier?.countsAsDeviceSales && !!achievement.deviceId;
}
