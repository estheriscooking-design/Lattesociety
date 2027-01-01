// Tout le monde peut lire les rayons fermés ; seule Esther peut les changer.
import type { NextRequest } from "next/server";
import { RAYONS } from "@/lib/carte";
import { connectee } from "@/lib/esther";
import { fermes, regler } from "@/lib/rayons";

const sansCache = { headers: { "Cache-Control": "no-store" } };

export async function GET() {
  // Si la base ne répond pas, on laisse tout ouvert : la commande sera contrôlée à l'envoi
  return Response.json({ fermes: await fermes().catch(() => []) }, sansCache);
}

export async function POST(req: NextRequest) {
  if (!connectee(req)) return Response.json({ erreur: "Code demandé." }, { status: 401 });
  const corps = (await req.json().catch(() => null)) as { rayon?: string; disponible?: unknown } | null;
  const rayon = RAYONS.find((r) => r.id === corps?.rayon)?.id;
  if (!rayon || typeof corps?.disponible !== "boolean") return Response.json({ erreur: "Demande illisible." }, { status: 400 });
  try {
    await regler(rayon, corps.disponible);
    return Response.json({ fermes: await fermes() }, sansCache);
  } catch (e) {
    console.error("Rayon non réglé", e);
    return Response.json({ erreur: "Le réglage n’a pas été enregistré." }, { status: 502 });
  }
}
