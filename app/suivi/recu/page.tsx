"use client";

// Le reçu d'une commande payée : un ticket de caisse posé sur la couleur du latté.
// « Enregistrer le reçu » passe par l'impression du navigateur (PDF ou papier).
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import { LATTES, fcfa } from "@/lib/carte";
import { INGREDIENTS } from "@/lib/ingredients";
import "./ticket.css";

type Vue = {
  numero: string;
  statut: "attente" | "payee" | "preparation" | "en-route" | "livree" | "annulee";
  lignes: { quantite: number; nom: string; detail: string }[];
  total: number;
  frais: number;
  remise: number;
  quartier: string;
  pour: string | null;
  quand: "vite" | { jour: string; heure: string };
};

// Les places autour du ticket : en haut à gauche, à droite, au milieu, en bas.
const PLACES = ["autour-1", "autour-2", "autour-3", "autour-4", "autour-5"];
const PAR_DEFAUT = ["cafe", "cannelle", "glacon", "vanille", "speculoos"];

export default function Recu() {
  const [vue, setVue] = useState<Vue | null>(null);
  const [introuvable, setIntrouvable] = useState(false);
  const [suivi, setSuivi] = useState("/suivi");

  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("c");
    if (!id) {
      setIntrouvable(true);
      return;
    }
    setSuivi(`/suivi?c=${encodeURIComponent(id)}`);
    fetch(`/api/commandes/${id}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((v: Vue) => setVue(v))
      .catch(() => setIntrouvable(true));
  }, []);

  const premier = vue ? LATTES.find((l) => vue.lignes.some((x) => x.nom === l.nom)) : undefined;
  const fond = premier?.fond ?? "#F9CF9A";
  const teinte = premier?.teinte ?? "#4d2f2f";
  // Les ingrédients du latté commandé, sans doublon, complétés si le latté en a moins de cinq.
  const autour = [...new Set([...(premier ? (INGREDIENTS[premier.photo ?? premier.id] ?? []).map((g) => g.nom) : []), ...PAR_DEFAUT])].slice(0, PLACES.length);
  const sousTotal = vue ? vue.total - vue.frais + vue.remise : 0;
  const paye = vue && vue.statut !== "attente" && vue.statut !== "annulee";

  return (
    <main className="page-ticket" style={{ background: fond, "--teinte-latte": teinte } as CSSProperties}>
      {vue && autour.map((nom, i) => (
        <Image key={nom} className={`autour ${PLACES[i]}`} src={`/ingredients/photo/${nom}.webp`} alt="" width={200} height={200} aria-hidden="true" />
      ))}

      {introuvable && (
        <div className="ticket-vide">
          <h1>Reçu introuvable</h1>
          <p>Le lien est peut-être incomplet. Ouvrez-le depuis la page de suivi de votre commande.</p>
          <Link className="bouton" href="/">Retour à la boutique</Link>
        </div>
      )}

      {!introuvable && !vue && <p className="ticket-attente" role="status">Un instant…</p>}

      {vue && (
        <>
          <div className="ticket-cadre">
          <span className="scotch" aria-hidden="true" />
          <article className="ticket" aria-label={`Reçu de la commande ${vue.numero}`}>
            <header className="ticket-tete">
              <Image src="/logo/script-brun.png" alt="The Latte Society" width={260} height={90} priority />
              <p className="ticket-titre">Reçu</p>
              <p>Commande n° {vue.numero}</p>
              <p>Cotonou, Bénin</p>
            </header>

            <hr />{/* slop-ok : pointillés du ticket */}
            <ul className="ticket-lignes">
              {vue.lignes.map((l, i) => (
                <li key={i}>
                  <span>
                    {l.quantite} × {l.nom}
                  </span>
                  {l.detail && <small>{l.detail}</small>}
                </li>
              ))}
            </ul>
            <hr />{/* slop-ok : pointillés du ticket */}

            <dl className="ticket-totaux">
              <div><dt>Sous-total</dt><dd>{fcfa(sousTotal)}</dd></div>
              <div><dt>Livraison, {vue.quartier}</dt><dd>{fcfa(vue.frais)}</dd></div>
              {vue.remise > 0 && <div><dt>Latté offert, carte</dt><dd>− {fcfa(vue.remise)}</dd></div>}
              <div><dt>Paiement</dt><dd>{paye ? "Mobile Money" : "En attente"}</dd></div>
            </dl>
            <hr />{/* slop-ok : pointillés du ticket */}
            <p className="ticket-total">
              <span>Total</span>
              <strong>{fcfa(vue.total)}</strong>
            </p>
            <hr />{/* slop-ok : pointillés du ticket */}

            <div className="ticket-merci">
              {/* Un sourire qui fait un clin d'œil, tracé à la main. */}
              <svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
                <circle cx="32" cy="32" r="28" />
                <circle cx="22" cy="26" r="3" fill="currentColor" stroke="none" />
                <path d="M37 26h9" />
                <path d="M19 38c4 7 9 10 13 10s9-3 13-10" />
              </svg>
              <p>Merci !</p>
              <small>{vue.pour ? `Offert à ${vue.pour}. ` : ""}Préparé à la main par Esther.</small>
            </div>

            <div className="code-barres" aria-hidden="true">
              {codeBarres(vue.numero).map((w, i) => (
                <span key={i} style={{ width: w }} />
              ))}
            </div>
            <p className="ticket-numero">{vue.numero}</p>
          </article>
          </div>

          <nav className="ticket-actions" aria-label="Après le reçu">
            <button type="button" className="bouton bouton-grand" onClick={() => window.print()}>
              Enregistrer le reçu
            </button>
            <Link href={suivi}>Retour au suivi</Link>
            <Link href="/">Retour à la boutique</Link>
          </nav>
        </>
      )}
    </main>
  );
}

// Des barres dont la largeur vient du numéro : toujours les mêmes pour une commande.
function codeBarres(texte: string) {
  const barres: number[] = [];
  for (let i = 0; i < 38; i++) {
    const c = texte.charCodeAt(i % Math.max(texte.length, 1)) || 7;
    barres.push(((c * (i + 3)) % 4) + 1);
  }
  return barres;
}
