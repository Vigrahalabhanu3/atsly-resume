import jwt from "jsonwebtoken";

const AUTH_SECRET = process.env.AUTH_SECRET || "atsly_jwt_super_secure_secret_default_key_2026";
const TOKEN_EXPIRY = "7d";

export interface TokenPayload {
  id: string;
  userId: string;
  email: string;
  name: string;
  role?: string;
  tokenVersion?: number;
}

export function signToken(payload: {
  id?: string;
  userId?: string;
  email: string;
  name: string;
  role?: string;
  tokenVersion?: number;
}): string {
  const normalized: TokenPayload = {
    id: payload.id || payload.userId || "",
    userId: payload.userId || payload.id || "",
    email: payload.email,
    name: payload.name,
    role: payload.role || "user",
    tokenVersion: typeof payload.tokenVersion === "number" ? payload.tokenVersion : 0,
  };
  return jwt.sign(normalized, AUTH_SECRET, { expiresIn: TOKEN_EXPIRY });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, AUTH_SECRET) as unknown as Record<string, unknown>;
    if (!decoded) return null;
    return {
      id: String(decoded.id || decoded.userId || ""),
      userId: String(decoded.userId || decoded.id || ""),
      email: String(decoded.email || ""),
      name: String(decoded.name || ""),
      role: String(decoded.role || "user"),
      tokenVersion: typeof decoded.tokenVersion === "number" ? decoded.tokenVersion : 0,
    };
  } catch {
    return null;
  }
}
