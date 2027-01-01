"use client";

// La commande pour un bureau ou un événement : beaucoup de lattés, une seule livraison, une seule facture.
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import Tournees from "@/components/Tournees";
import { verifierEnFrancais } from "@/lib/formulaire";
import {
  LAITS,
  laitsDe,
  photoDe,
  CARTE as EN_VENTE,
  LIMITE_GROUPE,
  MINI_GROUPE,
  PERSONNALISATIONS,
  QUARTIERS,
  cleLigne,
  fcfa,
  heureEnClair,
  jourEnClair,
  prixLigne,
  type Ligne,
} from "@/lib/carte";

const CARTE = EN_VENTE.filter((l) => !l.libre);

const VERSIONS = LAITS.flatMap((lait) =>
  lait.id !== "classique"
    ? [
        { id: lait.id, nom: lait.nom, prix: lait.prix, lait: lait.id, mousse: undefined },
        { id: `${lait.id}-sans`, nom: `${lait.nom}, sans cold foam`, prix: lait.prix, lait: lait.id, mousse: "sans" as const },
      ]
    : [{ id: lait.id, nom: lait.nom, prix: lait.prix, lait: lait.id, mousse: undefined }],
);

// Chaque boisson n'a que ses laits
const versionsDe = (latte: (typeof CARTE)[number]) =>
  laitsDe(latte).length === 0
    ? [{ id: "unite", nom: "À l’unité", prix: 0, lait: "classique", mousse: undefined }]
    : VERSIONS.filter((v) => laitsDe(latte).some((o) => o.id === v.lait));

const provenance = () => {
  try {
    return sessionStorage.getItem("latte-society-source") ?? "direct";
  } catch {
    return "direct";
  }
};

export default function Groupes() {
  const [quantites, setQuantites] = useState<Record<string, number>>({});
  const [f, setF] = useState({
    societe: "",
    nom: "",
    telephone: "",
    quartier: "",
    lieu: "",
    jour: "",
    heure: "",
    note: "",
    facture: false,
    perso: "aucune",
    prenoms: "",
    texteAutocollant: "",
  });
  const [logo, setLogo] = useState<{ nom: string; donnees: string } | null>(null);
  const [refusLogo, setRefusLogo] = useState("");
  const lireLogo = (fichier: File | undefined) => {
    setRefusLogo("");
    setLogo(null);
    if (!fichier) return;
    if (!["image/png", "image/jpeg", "application/pdf"].includes(fichier.type))
      return setRefusLogo("Envoyez une image PNG ou JPEG, ou un PDF.");
    if (fichier.size > 2_000_000) return setRefusLogo("Ce fichier dépasse 2 Mo. Envoyez une version plus légère.");
    const lecteur = new FileReader();
    lecteur.onload = () => setLogo({ nom: fichier.name, donnees: String(lecteur.result) });
    lecteur.readAsDataURL(fichier);
  };
  const [envoi, setEnvoi] = useState(false);
  const [refus, setRefus] = useState("");
  const champ = (
    k: "societe" | "nom" | "telephone" | "quartier" | "lieu" | "note" | "prenoms" | "texteAutocollant",
  ) => ({
    value: f[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setF((x) => ({ ...x, [k]: e.target.value })),
  });

  const lignes: Ligne[] = CARTE.flatMap((latte) =>
    versionsDe(latte).flatMap((lait) => {
      const quantite = quantites[`${latte.id}|${lait.id}`] ?? 0;
      if (!quantite) return [];
      const l = { latte: latte.id, lait: lait.lait, mousse: lait.mousse, sirops: [], supplements: [], quantite };
      return [{ ...l, cle: cleLigne(l) }];
    }),
  );
  const gobelets = lignes.reduce((s, l) => s + l.quantite, 0);
  const total = lignes.reduce((s, l) => s + prixLigne(l), 0);
  const frais = QUARTIERS.find((q) => q.nom === f.quartier)?.frais ?? 0;
  const perso = PERSONNALISATIONS.find((p) => p.id === f.perso) ?? PERSONNALISATIONS[0];
  const supplement = perso.prix * gobelets;
  const manque = MINI_GROUPE - gobelets;
  const changer = (cle: string, d: number) =>
    setQuantites((q) => ({ ...q, [cle]: Math.min(100, Math.max(0, (q[cle] ?? 0) + d)) }));

  const payer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manque > 0 || !f.jour || !f.heure) return;
    setEnvoi(true);
    setRefus("");
    try {
      const r = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, groupe: true, cadeau: false, lignes, logo: logo?.donnees ?? "", source: provenance() }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erreur);
      window.location.assign(j.url);
    } catch (err) {
      setRefus(
        err instanceof Error && err.message
          ? err.message
          : "La commande n’est pas partie. Vérifiez votre connexion et réessayez.",
      );
      setEnvoi(false);
    }
  };

  return (
    <main className="suivi">
      <Link href="/" aria-label="The Latte Society, accueil">
        <Image src="/logo/autocollant-orange.png" alt="" width={1024} height={1024} sizes="140px" priority />
      </Link>
      <h1>Pour le bureau ou la fête.</h1>
      <p>
        Dix articles ou plus, livrés en une seule fois à l’heure de votre réunion ou de votre fête. Un prénom sur chaque
        gobelet, offert. Commandez la veille avant {heureEnClair(LIMITE_GROUPE)}, le paiement se fait en ligne, en une
        fois, par MTN MoMo ou Moov Money.
      </p>

      <form className="groupe" onSubmit={payer} {...verifierEnFrancais}>
        <section className="suivi-detail">
          <h2>La carte</h2>
          <ul className="lignes">
            {CARTE.map((latte) => (
              <li key={latte.id} className="ligne">
                <span className="groupe-vignette" style={{ background: latte.fond }} aria-hidden="true">
                  <Image src={`/lattes/photo/${photoDe(latte)}.webp`} alt="" width={440} height={760} sizes="56px" />
                </span>
                <div className="ligne-texte">
                  <strong>{latte.nom}</strong>
                </div>
                <div className="groupe-laits">
                  {versionsDe(latte).map((lait) => {
                    const cle = `${latte.id}|${lait.id}`;
                    return (
                      <div key={lait.id} className="groupe-lait">
                        <span>
                          {lait.nom} · {fcfa(latte.prix + (lait.prix ?? 0))}
                        </span>
                        <div className="compteur">
                          <button
                            type="button"
                            aria-label={`Un ${latte.nom} de moins, ${lait.nom.toLowerCase()}`}
                            disabled={!quantites[cle]}
                            onClick={() => changer(cle, -1)}
                          >
                            −
                          </button>
                          <output>{quantites[cle] ?? 0}</output>
                          <button
                            type="button"
                            aria-label={`Un ${latte.nom} de plus, ${lait.nom.toLowerCase()}`}
                            onClick={() => changer(cle, 1)}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
          <p>Crème incluse. La crème (cold foam) contient du lait.</p>
          <p>
            {gobelets} article{gobelets > 1 ? "s" : ""} choisi{gobelets > 1 ? "s" : ""}.
            {gobelets === 0 ? ` Choisissez au moins ${MINI_GROUPE} articles.` : manque > 0 ? ` Ajoutez-en encore ${manque} pour arriver à ${MINI_GROUPE}.` : ""}
          </p>
        </section>

        <section className="suivi-detail">
          <h2>Les gobelets</h2>
          <fieldset className="choix">
            <legend>Personnaliser les gobelets</legend>
            <div className="choix-liste">
              {PERSONNALISATIONS.map((p) => (
                <label key={p.id} className={f.perso === p.id ? "option option-cochee" : "option"}>
                  <input
                    type="radio"
                    name="perso"
                    checked={f.perso === p.id}
                    onChange={() => setF((x) => ({ ...x, perso: p.id, jour: "", heure: "" }))}
                  />
                  {p.nom}
                  {p.prix ? `, + ${fcfa(p.prix)} par gobelet` : p.id === "prenoms" ? ", offert" : ""}
                </label>
              ))}
            </div>
            <p>
              {perso.texte}
              {perso.delai > 1 ? ` Il faut ${perso.delai} jours pour l’imprimer.` : ""}
            </p>
          </fieldset>
          {f.perso === "prenoms" && (
            <label className="champ">
              Les prénoms, un par ligne
              <textarea required rows={6} maxLength={4000} placeholder={"Mireille\nKoffi\nAïcha"} {...champ("prenoms")} />
            </label>
          )}
          {f.perso === "autocollant" && (
            <>
              <label className="champ">
                Votre logo (PNG, JPEG ou PDF, 2 Mo au plus)
                <input
                  type="file"
                  accept="image/png,image/jpeg,application/pdf"
                  onChange={(e) => lireLogo(e.target.files?.[0])}
                />
              </label>
              {logo && <p>Fichier prêt : {logo.nom}</p>}
              {refusLogo && (
                <p className="erreur" role="alert">
                  {refusLogo}
                </p>
              )}
              <label className="champ">
                Ou le texte à imprimer
                <input maxLength={120} placeholder="Les 30 ans de Mireille" {...champ("texteAutocollant")} />
              </label>
            </>
          )}
        </section>

        <section className="suivi-detail">
          <h2>Pour qui</h2>
          <label className="champ">
            L’entreprise ou l’événement
            <input required placeholder="Cabinet Dossou, anniversaire de Mireille" {...champ("societe")} />
          </label>
          <label className="champ">
            Votre nom
            <input required autoComplete="name" {...champ("nom")} />
          </label>
          <label className="champ">
            Votre numéro
            <input required type="tel" inputMode="tel" autoComplete="tel" placeholder="01 00 00 00 00" {...champ("telephone")} />
          </label>
          <label className="case">
            <input
              type="checkbox"
              checked={f.facture}
              onChange={(e) => setF((x) => ({ ...x, facture: e.target.checked }))}
            />
            Il me faut une facture
          </label>
        </section>

        <section className="suivi-detail">
          <h2>La livraison</h2>
          <label className="champ">
            Le quartier
            <select required {...champ("quartier")}>
              <option value="">Choisissez le quartier</option>
              {(["Cotonou", "Abomey-Calavi"] as const).map((ville) => (
                <optgroup key={ville} label={ville}>
                  {QUARTIERS.filter((q) => q.ville === ville)
                    .sort(
                      (a, b) =>
                        Number(a.nom.startsWith("Autre")) - Number(b.nom.startsWith("Autre")) ||
                        a.nom.localeCompare(b.nom, "fr"),
                    )
                    .map((q) => (
                      <option key={q.nom} value={q.nom}>
                        {q.nom}, livraison {fcfa(q.frais)}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
          </label>
          <label className="champ">
            Le lieu de livraison
            <textarea
              required
              rows={3}
              placeholder="Immeuble, étage, repères, et la personne à demander à l’accueil."
              {...champ("lieu")}
            />
          </label>
          <Tournees
            quartier={f.quartier}
            gobelets={gobelets}
            groupe
            perso={f.perso}
            jour={f.jour}
            heure={f.heure}
            onChoisir={(jour, heure) => setF((x) => ({ ...x, jour, heure }))}
          />
          <label className="champ">
            Des précisions, si besoin
            <textarea rows={3} maxLength={500} placeholder="Une allergie, un prénom sur chaque gobelet." {...champ("note")} />
          </label>
        </section>

        <section className="suivi-detail">
          <h2>À payer</h2>
          <p className="total">
            <span>
              {gobelets} article{gobelets > 1 ? "s" : ""}
            </span>
            <strong>{fcfa(total)}</strong>
          </p>
          {supplement > 0 && (
            <p className="total">
              <span>Autocollants à votre nom</span>
              <strong>{fcfa(supplement)}</strong>
            </p>
          )}
          <p className="total">
            <span>Livraison</span>
            <strong>{fcfa(frais)}</strong>
          </p>
          <p className="total total-fort">
            <span>Total</span>
            <strong>{fcfa(total + supplement + frais)}</strong>
          </p>
          {f.jour && f.heure && (
            <p>
              Livraison {jourEnClair(f.jour).toLowerCase()}, vers {heureEnClair(f.heure)}.
            </p>
          )}
          <button className="bouton bouton-grand bouton-large" disabled={envoi || manque > 0}>
            {envoi ? "Un instant…" : manque > 0 ? `Ajoutez ${manque} article${manque > 1 ? "s" : ""}` : `Payer ${fcfa(total + supplement + frais)}`}
          </button>
          {refus && (
            <p className="erreur" role="alert">
              {refus}
            </p>
          )}
        </section>
      </form>
      <Link className="lien" href="/">
        Revenir à la carte
      </Link>
    </main>
  );
}
