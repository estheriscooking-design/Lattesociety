import type { NextRequest } from "next/server";
import { jetonCadeau, lister } from "@/lib/commandes";
import { connectee } from "@/lib/esther";
import { fedapayActif } from "@/lib/fedapay";

export async function GET(req: NextRequest) {
  if (!connectee(req)) return Response.json({ erreur: "Code demandé." }, { status: 401 });
  try {
    return Response.json(
      {
        commandes: (await lister()).map((c) => ({ ...c, lienCadeau: c.cadeau ? jetonCadeau(c.id) : null })),
        demo: !fedapayActif(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (e) {
    // Le message s'affiche sur l'écran d'Esther : elle peut le transmettre tel quel
    console.error("GET /api/esther/commandes", e);
    const message = e instanceof Error ? e.message : String(e);
    return Response.json({ erreur: message }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
