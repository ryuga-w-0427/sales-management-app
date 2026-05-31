import { cookies } from "next/headers";
import { verifyJWT, JWTPayload } from "./auth";

export const COOKIE_NAME = "auth-token";

export async function getAuthUser(): Promise<JWTPayload | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifyJWT(token);
  } catch {
    return null;
  }
}

export async function requireAuth(): Promise<JWTPayload> {
  const user = await getAuthUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

/**
 * SUPER_ADMIN が activeStoreId を持つ場合はそちらを返す。
 * null = 全店舗参照 (SUPER_ADMIN のデフォルト)
 */
export function getEffectiveStoreId(user: JWTPayload): string | null {
  if (user.role === "SUPER_ADMIN") {
    return user.activeStoreId ?? null;
  }
  return user.activeStoreId ?? user.storeId ?? null;
}

export function isSuperAdmin(user: JWTPayload) {
  return user.role === "SUPER_ADMIN";
}

export function isStoreAdmin(user: JWTPayload) {
  return user.role === "STORE_ADMIN" || user.role === "SUPER_ADMIN";
}
