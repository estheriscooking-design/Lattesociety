// Les rayons qu'Esther met « pas disponible ». Gardé comme un journal dans latte_visites
// (lignes « rayon:<id>:on|off », la dernière l'emporte) : aucune table à créer. En local, un fichier.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { CARTE, RAYONS, rayonDe, type Ligne } from "./carte";

// Ce qu'Esther peut fermer : un rayon entier, ou un dessert à la fois
export const FERMABLES: { id: string; nom: string }[] = [
  ...RAYONS,
  ...CARTE.filter((l) => rayonDe(l) === "dessert"),
];

const FICHIER = path.join(process.cwd(), ".data", "rayons.json");
const supabase = () =>
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
    ? {
        url: `${process.env.SUPABASE_URL.trim().replace(/\/+$/, "")}/rest/v1/latte_visites`,
        cle: process.env.SUPABASE_SERVICE_ROLE_KEY.trim(),
      }
    : null;
const entetes = (cle: string) => ({ apikey: cle, Authorization: `Bearer ${cle}`, "Content-Type": "application/json" });

async function journal(): Promise<string[]> {
  const s = supabase();
  if (!s) return JSON.parse(await readFile(FICHIER, "utf8").catch(() => "[]"));
  const r = await fetch(`${s.url}?quoi=like.rayon:*&select=quoi&order=id.desc&limit=100`, { headers: entetes(s.cle), cache: "no-store" });
  if (!r.ok) throw new Error(`Supabase ${r.status}`);
  return ((await r.json()) as { quoi: string }[]).map((l) => l.quoi).reverse();
}

// La liste des rayons fermés
export async function fermes(): Promise<string[]> {
  const lignes = await journal();
  return FERMABLES.map((r) => r.id).filter((id) => lignes.filter((l) => l.startsWith(`rayon:${id}:`)).at(-1)?.endsWith(":off"));
}

export async function regler(rayon: string, disponible: boolean) {
  const quoi = `rayon:${rayon}:${disponible ? "on" : "off"}`;
  const s = supabase();
  if (s) {
    const r = await fetch(s.url, { method: "POST", headers: entetes(s.cle), body: JSON.stringify({ quoi }) });
    if (!r.ok) throw new Error(`Supabase ${r.status}`);
    return;
  }
  const lignes = await journal();
  await mkdir(path.dirname(FICHIER), { recursive: true });
  await writeFile(FICHIER, JSON.stringify([...lignes, quoi]));
}

export async function refusRayon(lignes: Ligne[]) {
  const liste = await fermes().catch(() => [] as string[]);
  const pris = CARTE.filter((x) => lignes.some((l) => l.latte === x.id));
  const bloque = FERMABLES.find((f) => liste.includes(f.id) && pris.some((x) => x.id === f.id || rayonDe(x) === f.id));
  return bloque ? `${bloque.nom} : pas disponible pour le moment. Retirez cet article de votre panier.` : null;
}
