// L'accès à l'écran d'Esther : un code (ESTHER_CODE), échangé contre un cookie.
import { createHash, timingSafeEqual } from "node:crypto";
import type { NextRequest } from "next/server";

export const COOKIE = "esther";
// Le code tel que posé sur Vercel, sans espace ni retour à la ligne collé par erreur
const codeAttendu = () => process.env.ESTHER_CODE?.trim() || null;

export const jeton = () => {
  const attendu = codeAttendu();
  return attendu ? createHash("sha256").update(`latte-society|${attendu}`).digest("hex") : null;
};

export function codeJuste(code: string) {
  const attendu = codeAttendu();
  if (!attendu) return false;
  const a = createHash("sha256").update(code).digest();
  const b = createHash("sha256").update(attendu).digest();
  return timingSafeEqual(a, b);
}

export const connectee = (req: NextRequest) => {
  const j = jeton();
  return !!j && req.cookies.get(COOKIE)?.value === j;
};
