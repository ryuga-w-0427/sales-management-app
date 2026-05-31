import { SignJWT, jwtVerify } from "jose";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "dev-secret-change-in-production-min32chars!!"
);

export interface JWTPayload {
  userId: string;
  name: string;
  role: string;                  // "STAFF" | "STORE_ADMIN" | "SUPER_ADMIN"
  storeId: string | null;        // 所属店舗
  storeName: string | null;
  activeStoreId: string | null;  // 現在表示中の店舗 (SUPER_ADMINが切り替えた場合)
  activeStoreName: string | null;
  mustChangePassword: boolean;   // 初期パスワード変更が必要
}

export async function signJWT(payload: JWTPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(secret);
}

export async function verifyJWT(token: string): Promise<JWTPayload> {
  const { payload } = await jwtVerify(token, secret);
  return payload as unknown as JWTPayload;
}
