"use client";

// Les interrupteurs d'Esther : un rayon ou un dessert fermé s'affiche « pas disponible » sur le site.
import { useEffect, useState } from "react";
import { CARTE, RAYONS, rayonDe } from "@/lib/carte";

const FERMABLES: { id: string; nom: string }[] = [...RAYONS, ...CARTE.filter((l) => rayonDe(l) === "dessert")];

export default function RayonsEsther() {
  const [fermes, setFermes] = useState<string[] | null>(null);
  const [erreur, setErreur] = useState("");
  useEffect(() => {
    fetch("/api/rayons", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setFermes(j.fermes))
      .catch(() => setErreur("Les rayons ne se chargent pas, rechargez la page."));
  }, []);
  const changer = async (rayon: string, disponible: boolean) => {
    setErreur("");
    const r = await fetch("/api/rayons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rayon, disponible }),
    }).catch(() => null);
    if (r?.ok) setFermes((await r.json()).fermes);
    else setErreur("Le réglage n’a pas été enregistré, réessayez.");
  };
  return (
    <div role="group" aria-label="Ce qui est disponible">
      <p>Touchez un rayon ou un dessert pour l’ouvrir ou le fermer :</p>
      <div className="choix-liste">
        {fermes && FERMABLES.map((r) => {
          const ouvert = !fermes.includes(r.id);
          return (
            <button key={r.id} type="button" className={ouvert ? "lait lait-choisi" : "lait"} aria-pressed={ouvert} onClick={() => changer(r.id, !ouvert)}>
              {r.nom} : {ouvert ? "disponible" : "pas disponible"}
            </button>
          );
        })}
      </div>
      {erreur && <p className="erreur" role="alert">{erreur}</p>}
    </div>
  );
}
