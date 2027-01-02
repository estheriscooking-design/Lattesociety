"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import "./Boutique.css";
import BadgeEsther from "./BadgeEsther";
import { INGREDIENTS } from "@/lib/ingredients";
import Commande from "./Commande";
import { mesurer } from "@/lib/mesure";
import Gobelet3D, { type Commandes } from "./gobelet/Gobelet3D";
import { envoler } from "./gobelet/envol";
import {
  CONTENANCE,
  CREME,
  LAITS,
  laitsDe,
  MOUSSES,
  CARTE,
  LATTES,
  LIVRAISON,
  HORAIRES_TEXTE,
  RAYONS,
  photoDe,
  rayonDe,
  type Rayon,
  MAX_DESSUS,
  MAX_SIROPS,
  SIROPS,
  SUPPLEMENTS,
  cleLigne,
  fcfa,
  prixLigne,
  type Latte,
  type Ligne,
  type Option,
} from "@/lib/carte";

const CLE = "latte-society-panier-2";

type Panneau = "menu" | "lattes" | "faq" | "ingredients" | null;

// Hauteur des ingrédients pour une largeur de 400 px, largeur des gobelets pour une hauteur de 760 px.
const DIMENSIONS: Record<string, number> = {
  banane: 338, cafe: 461, cannelle: 445, caramel: 663, creme: 367, erable: 373, glacon: 250,
  matcha: 195, chocolat: 400, pistache: 315, "chocolat-blanc": 311, "pain-perdu": 335, speculoos: 345, "sucre-roux": 215, ube: 195, vanille: 233,
};
// Pour l'instant les gobelets sont des images ; la 3D reviendra quand elle aura ce niveau.
const AVEC_3D = false as boolean;

const GOBELET: Record<string, number> = { "banana-bread": 392, "cookies-butter-cloud": 397, "brown-sugar-shaken-espresso": 392, "matcha": 395, "frappe-pistache": 352, "frappe-chocolat-blanc": 395, "cookie-chocolat": 639, "cheesecake": 886 };

export default function Boutique() {
  const [latte, setLatte] = useState(0);
  const [quantite, setQuantite] = useState(1);
  const [lait, setLait] = useState("classique");
  const [mousse, setMousse] = useState("avec");
  // Chaque boisson a ses laits ; un choix qu'elle n'a pas retombe sur le lait entier
  const laits = laitsDe(CARTE[latte]);
  const laitActif = laits.some((o) => o.id === lait) ? lait : "classique";
  const sansMousse = laitActif !== "classique" && mousse === "sans" ? ("sans" as const) : undefined;
  const [panneau, setPanneau] = useState<Panneau>(null);
  const [panier, setPanier] = useState<Ligne[]>([]);
  const [compose, setCompose] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [charge, setCharge] = useState(false);
  const [offre, setOffre] = useState(false);
  const [suivi, setSuivi] = useState<string | null>(null);
  const [derniere, setDerniere] = useState<Ligne[]>([]);
  const panneauRef = useRef<HTMLDialogElement>(null);
  const [sens, setSens] = useState(1);
  const [troisD, setTroisD] = useState(false);
  const [decouvert, setDecouvert] = useState(false);
  const [ajoute, setAjoute] = useState(false);
  const gobelet = useRef<Commandes>(null);
  const [rayon, setRayon] = useState<Rayon>("latte");
  const [fermes, setFermes] = useState<string[]>([]);

  useEffect(() => {
    fetch("/api/rayons", { cache: "no-store" })
      .then((r) => r.json())
      .then((j) => setFermes(j.fermes ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      const brut = localStorage.getItem(CLE);
      // Le panier stocké ne se lit qu'après l'hydratation; attendre avant de le réenregistrer.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (brut) setPanier((JSON.parse(brut) as Ligne[]).filter((l) => CARTE.some((x) => x.id === l.latte)));
      setSuivi(localStorage.getItem("latte-society-suivi"));
      const avant = JSON.parse(localStorage.getItem("latte-society-derniere") ?? "[]") as Ligne[];
      setDerniere(avant.filter((l) => CARTE.some((x) => x.id === l.latte)));
    } catch {}
    setCharge(true);
  }, []);

  useEffect(() => {
    if (!charge) return;
    try {
      localStorage.setItem(CLE, JSON.stringify(panier));
    } catch {}
  }, [panier, charge]);

  useEffect(() => {
    if (!panneau) return;
    if (!panneauRef.current?.open) panneauRef.current?.showModal();
  }, [panneau]);

  useEffect(() => {
    let source = "direct";
    try {
      const de = new URLSearchParams(window.location.search).get("de");
      if (de) sessionStorage.setItem("latte-society-source", de);
      source = sessionStorage.getItem("latte-society-source") ?? "direct";
      if (sessionStorage.getItem("latte-society-visite")) return;
      sessionStorage.setItem("latte-society-visite", "1");
    } catch {}
    fetch("/api/visite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quoi: "visite", source }),
      keepalive: true,
    }).catch(() => {});
  }, []);

  const ajouter = useCallback((l: Omit<Ligne, "cle">) => {
    const cle = cleLigne(l);
    setPanier((p) => {
      const deja = p.find((x) => x.cle === cle);
      if (deja) return p.map((x) => (x.cle === cle ? { ...x, quantite: x.quantite + l.quantite } : x));
      return [...p, { ...l, cle }];
    });
  }, []);

  const total = panier.reduce((s, l) => s + prixLigne(l), 0);
  const nombre = panier.reduce((s, l) => s + l.quantite, 0);
  const actif = CARTE[latte];
  const infos = RAYONS.find((r) => r.id === rayon)!;
  const duRayon = CARTE.filter((l) => rayonDe(l) === rayon);
  const ferme = fermes.includes(rayon) || (rayonDe(actif) === rayon && fermes.includes(actif.id));

  const choisirRayon = (r: Rayon) => {
    const premier = CARTE.findIndex((l) => rayonDe(l) === r);
    if (r === "dessert" || premier < 0) setTroisD(false); // pas de gobelet 3D pour un dessert
    if (premier >= 0 && rayonDe(actif) !== r) setLatte(premier);
    setQuantite(1);
    setRayon(r);
  };

  const choisir = (index: number) => {
    setRayon(rayonDe(CARTE[index]));
    if (rayonDe(CARTE[index]) === "dessert") setTroisD(false);
    if (index !== latte) setSens(index > latte ? 1 : -1);
    setLatte(index);
    setQuantite(1);
  };

  // Un pas vers la saveur suivante (1) ou précédente (-1) : flèches, glissement, clavier.
  // Au bout d'un rayon, on passe au rayon voisin : la carte se parcourt d'un seul geste.
  const pas = useCallback((delta: number) => {
    const suivant = (latte + delta + CARTE.length) % CARTE.length;
    setSens(delta);
    setLatte(suivant);
    setRayon(rayonDe(CARTE[suivant]));
    if (rayonDe(CARTE[suivant]) === "dessert") setTroisD(false);
    setQuantite(1);
  }, [latte]);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if (panneau || ouvert || compose) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowRight") pas(1);
      if (e.key === "ArrowLeft") pas(-1);
    };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [panneau, ouvert, compose, pas]);

  // Une seule règle : glisser n'importe où passe à l'article suivant, puis au menu suivant.
  // La toile du gobelet applique la même de son côté.
  const scene = useRef<HTMLElement>(null);
  const doigt = useRef<{ x: number; y: number } | null>(null);
  const rayonAvant = useRef<Rayon>(rayon);
  const glissement = {
    onTouchStart: (e: React.TouchEvent) => {
      const t = e.target as Element;
      doigt.current = e.touches.length === 1 && !t.closest("canvas, .choix-lattes")
        ? { x: e.touches[0].clientX, y: e.touches[0].clientY }
        : null;
    },
    onTouchEnd: (e: React.TouchEvent) => {
      const d = doigt.current;
      doigt.current = null;
      if (!d) return;
      const dx = e.changedTouches[0].clientX - d.x;
      const dy = e.changedTouches[0].clientY - d.y;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      pas(dx < 0 ? 1 : -1);
    },
  };

  // Le nouveau menu arrive du côté d'où on l'appelle
  useEffect(() => {
    const ordre = (r: Rayon) => RAYONS.findIndex((x) => x.id === r);
    const cote = Math.sign(ordre(rayon) - ordre(rayonAvant.current));
    rayonAvant.current = rayon;
    if (!cote || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    scene.current?.animate(
      [{ transform: `translateX(${cote * 72}px)`, opacity: 0 }, { transform: "none", opacity: 1 }],
      { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
    );
  }, [rayon]);

  const ajouterActif = () => {
    if (actif.libre) {
      setCompose(true);
      return;
    }
    ajouter({ latte: actif.id, lait: laitActif, sirops: [], supplements: [], quantite, mousse: sansMousse });
    mesurer(`ajout:${actif.id}`);
    setQuantite(1);
    gobelet.current?.rebondir();
    envoler(gobelet.current?.photo() ?? `/produits/${photoDe(actif)}.webp`);
    setAjoute(true);
    window.setTimeout(() => setAjoute(false), 1300);
  };

  const ouvrirCommande = () => {
    setPanneau(null);
    setOffre(false);
    setOuvert(true);
    try {
      if (!sessionStorage.getItem("latte-society-panier")) {
        sessionStorage.setItem("latte-society-panier", "1");
        fetch("/api/visite", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quoi: "panier",
            source: sessionStorage.getItem("latte-society-source") ?? "direct",
          }),
          keepalive: true,
        }).catch(() => {});
      }
    } catch {}
  };

  const offrirActif = () => {
    setPanneau(null);
    setOffre(true);
    setPanier([]);
    if (actif.libre) {
      setCompose(true);
      return;
    }
    const ligne = { latte: actif.id, lait: laitActif, sirops: [], supplements: [], quantite: 1, mousse: sansMousse };
    setPanier([{ ...ligne, cle: cleLigne(ligne) }]);
    setOuvert(true);
  };

  return (
    <div className="boutique" style={{ "--fond-latte": actif.fond, "--teinte-latte": actif.teinte } as React.CSSProperties}>
      <header className="entete-boutique">
        <a className="logo-boutique" href="#haut" aria-label="The Latte Society, accueil">
          <Image src="/logo/script-brun.png" alt="Esther is cooking" width={600} height={357} priority />
          <span>The Latte Society</span>
        </a>
        <nav className="nav-entete" aria-label="Rubriques">
          <button type="button" onClick={() => setPanneau("lattes")}>La carte</button>
          <button type="button" onClick={() => setPanneau("faq")}>Questions</button>
        </nav>
        <div className="actions-entete">
          <button className="bouton-panier" type="button" onClick={ouvrirCommande} aria-label={`Ouvrir le panier, ${nombre} article${nombre > 1 ? "s" : ""}`}>
            <IconePanier />
            <span>Mon panier</span>
            <span className="nombre-panier" aria-live="polite">{nombre}</span>
          </button>
          <button className="bouton-menu" type="button" onClick={() => setPanneau("menu")} aria-label="Ouvrir le menu">
            <IconeMenu />
          </button>
        </div>
      </header>

      <main id="haut" className="boutique-principale">
        <div className="rayons" role="group" aria-label="Rayons">
          {RAYONS.map((r) => (
            <button key={r.id} type="button" className={rayon === r.id ? "lait lait-choisi" : "lait"} aria-pressed={rayon === r.id} onClick={() => choisirRayon(r.id)}>
              {r.nom}
              {fermes.includes(r.id) && <small>pas disponible</small>}
            </button>
          ))}
        </div>
        {duRayon.length === 0 ? (
          <section className="rayon-vide" ref={scene} {...glissement}>
            <h1 className="titre-geant">{infos.nom}</h1>
            <p>{ferme ? "Pas disponible pour le moment." : `Bientôt disponible, à ${fcfa(infos.prix)}.`}</p>
          </section>
        ) : (
        <section className="produit" aria-labelledby="nom-latte" ref={scene} {...glissement}>
          <div
            className={troisD ? "image-produit en-3d" : "image-produit"}
            onPointerMove={(e) => {
              // Les ingrédients suivent la souris, chacun selon sa profondeur
              if (e.pointerType !== "mouse") return;
              const r = e.currentTarget.getBoundingClientRect();
              e.currentTarget.style.setProperty("--px", String((e.clientX - r.left) / r.width - 0.5));
              e.currentTarget.style.setProperty("--py", String((e.clientY - r.top) / r.height - 0.5));
            }}
            onPointerLeave={(e) => {
              e.currentTarget.style.setProperty("--px", "0");
              e.currentTarget.style.setProperty("--py", "0");
            }}
          >
            {/* Tous les gobelets restent montés : changer de latté ne recharge rien, il n'y a plus de blanc. */}
            {CARTE.map((l, index) => (
              <div key={l.id} className={index === latte ? "scene-latte scene-active" : "scene-latte"} aria-hidden={index !== latte}>
                {(INGREDIENTS[photoDe(l)] ?? []).map((g, n) => (
                  <Image
                    key={g.nom + n}
                    className="ingredient-flottant"
                    src={`/ingredients/photo/${g.nom}.webp`}
                    alt=""
                    width={400}
                    height={DIMENSIONS[g.nom] ?? 400}
                    sizes="(max-width: 760px) 26vw, 13vw"
                    loading="eager"
                    style={{ "--x": `${g.x}%`, "--y": `${g.y}%`, "--l": `${g.l}%`, "--r": `${g.r}deg`, "--d": `${120 + n * 60}ms`, "--p": `${14 + ((n * 7) % 26)}px`, "--f": `${-n * 1.3}s` } as React.CSSProperties}
                  />
                ))}
                <Image
                  className="gobelet-produit"
                  src={`/produits/${photoDe(l)}.webp`}
                  alt={index === latte ? `${l.nom}, préparé par Esther` : ""}
                  width={GOBELET[photoDe(l)] ?? 440}
                  height={760}
                  preload={index === latte}
                  loading="eager"
                  sizes={rayonDe(l) === "dessert" ? "(max-width: 760px) 100vw, 50vw" : "(max-width: 760px) 52vw, 26vw"}
                />
              </div>
            ))}
            {AVEC_3D && rayon !== "dessert" && (
              <Gobelet3D
                etat={{ latte: photoDe(actif), sens, mousse: !sansMousse, avoine: laitActif !== "classique", ouvert: decouvert }}
                contenance={CONTENANCE}
                commandes={gobelet}
                onPret={setTroisD}
                onCouvercle={() => setDecouvert((v) => !v)}
                onPas={pas}
              />
            )}
            <BadgeEsther key={actif.id} />
            {troisD && (
              <button type="button" className="bouton-couvercle" aria-pressed={decouvert} onClick={() => setDecouvert((v) => !v)}>
                {decouvert ? "Refermer" : "Soulevez le couvercle"}
              </button>
            )}
          </div>

          <div className="choix-lattes" aria-label="Choisir une saveur">
            <button className="fleche-latte" type="button" aria-label="Saveur précédente" onClick={() => pas(-1)}>
              <IconeFleche direction="gauche" />
            </button>
            <div className="rail-lattes">
              {CARTE.map((l, index) => rayonDe(l) !== rayon ? null : (
                <button
                  key={l.id}
                  type="button"
                  className={index === latte ? "vignette-latte vignette-active" : "vignette-latte"}
                  aria-label={`Choisir ${l.nom}${l.mois ? `, ${l.mois}` : ""}`}
                  aria-pressed={index === latte}
                  onClick={() => choisir(index)}
                >
                  <Image src={`/produits/${photoDe(l)}.webp`} alt="" width={GOBELET[photoDe(l)] ?? 440} height={760} sizes="40px" />
                  <span>{fermes.includes(l.id) ? "Pas disponible" : l.nom.replace(/ (Latté|Shaken Espresso|Frappé| au chocolat).*/, "")}</span>
                </button>
              ))}
            </div>
            <button className="fleche-latte" type="button" aria-label="Saveur suivante" onClick={() => pas(1)}>
              <IconeFleche direction="droite" />
            </button>
          </div>

          <div className="fiche-produit">
            <p className="format-produit">{rayon === "dessert" ? "Dessert · à l’unité" : `${infos.un} · ${CONTENANCE} · ${sansMousse ? "sans cold foam" : CREME}`}</p>
            <h1 id="nom-latte" key={actif.id} className={actif.nom.length > 22 ? "titre-geant titre-long" : "titre-geant"} aria-label={actif.nom}>
              {actif.nom.split(" ").map((mot, i) => (
                <span key={i} aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>{mot}</span>
              ))}
            </h1>
            {actif.mois && <p className="mois-produit">{actif.mois}</p>}
            {rayon === "frappuccino" && <p className="base-produit">Un frappé, c’est une boisson broyée avec la glace : épaisse, très froide, à la paille.</p>}
            {actif.base && <p className="base-produit">{actif.base}</p>}
            <p className="description-produit">{actif.texte}</p>
            <button className="lien-details" type="button" onClick={() => setPanneau("ingredients")}>
              <IconePlus /> Ingrédients et allergènes
            </button>
            {!actif.libre && laits.length > 1 && <ChoixLait laits={laits} prix={actif.prix} lait={laitActif} onChange={setLait} mousse={mousse} onMousse={setMousse} />}
            <div className="achat-produit">
              {!actif.libre && (
                <div className="quantite-produit" role="group" aria-label="Quantité">
                  <button type="button" aria-label={`Un ${actif.nom} de moins`} disabled={quantite <= 1} onClick={() => setQuantite((q) => Math.max(1, q - 1))}>−</button>
                  <output aria-live="polite">{quantite}</output>
                  <button type="button" aria-label={`Un ${actif.nom} de plus`} onClick={() => setQuantite((q) => Math.min(20, q + 1))}>+</button>
                </div>
              )}
              <button className="ajouter-panier" type="button" onClick={ajouterActif} disabled={ferme}>
                <span>{ferme ? "Pas disponible" : actif.libre ? "Composer mon latté" : ajoute ? "Ajouté ✓" : "Ajouter au panier"}</span>
                {!actif.libre && !ferme && <strong>{fcfa(prixAvec(actif.prix, laitActif) * quantite)}</strong>}
              </button>
            </div>
            <p className="livraison-courte">Tournées à heure fixe · {fcfa(LIVRAISON.mini)} à {fcfa(LIVRAISON.maxi)} · MTN ou Moov Money</p>
          </div>
        </section>

        )}

        <section className="raccourcis-boutique" aria-label="Autres informations">
          <button type="button" onClick={() => setPanneau("faq")}>Questions fréquentes</button>
          <Link href="/groupes">Bureaux et fêtes</Link>
          <button type="button" onClick={offrirActif} hidden={ferme || duRayon.length === 0}>Offrir en cadeau</button>
          {suivi && <Link href={`/suivi?c=${suivi}`}>Suivre ma commande</Link>}
          {derniere.length > 0 && (
            <button type="button" onClick={() => { derniere.forEach(ajouter); setOuvert(true); }}>
              Ajouter ma dernière commande
            </button>
          )}
        </section>
      </main>

      <footer className="pied-boutique">
        <div><p>The Latte Society · Cotonou et Abomey-Calavi</p><p>Préparé à la commande par Esther</p></div>
        <nav aria-label="Réseaux sociaux">
          <a href="https://www.instagram.com/esther_is_cooking/" rel="noopener noreferrer">Instagram</a>
          <a href="https://www.tiktok.com/@esther__tito" rel="noopener noreferrer">TikTok</a>
        </nav>
        <p>© The Latte Society</p>
      </footer>

      {panneau && (
        <dialog
          ref={panneauRef}
          className="panneau-boutique"
          aria-labelledby="titre-panneau"
          onClose={() => setPanneau(null)}
        >
          <div className="panneau-entete">
            <h2 id="titre-panneau">{titrePanneau(panneau, actif.nom)}</h2>
            {panneau === "lattes" && <span className="pastille-titre" aria-label={`${CARTE.length} articles`}>{CARTE.length}</span>}
            <button type="button" className="fermer-panneau" aria-label="Fermer" onClick={() => panneauRef.current?.close()}>
              <IconeFermer />
            </button>
          </div>
          <div className="panneau-contenu">
            {panneau === "menu" && (
              <nav className="liens-menu" aria-label="Menu principal">
                <button type="button" onClick={() => setPanneau("lattes")}>La carte</button>
                <button type="button" onClick={() => setPanneau("faq")}>Questions fréquentes</button>
                <button type="button" onClick={ouvrirCommande}>Mon panier ({nombre})</button>
                <Link href="/groupes" onClick={() => setPanneau(null)}>Bureaux et fêtes</Link>
                {!ferme && duRayon.length > 0 && <button type="button" onClick={offrirActif}>Offrir en cadeau</button>}
              </nav>
            )}
            {panneau === "lattes" && (
              <ul className="liste-lattes">
                {CARTE.map((l, index) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      aria-current={index === latte ? "true" : undefined}
                      onClick={() => { choisir(index); panneauRef.current?.close(); }}
                    >
                      <span className="vignette-liste" style={{ background: l.fond }}>
                        <Image src={`/produits/${photoDe(l)}.webp`} alt="" width={GOBELET[photoDe(l)] ?? 440} height={760} sizes="44px" />
                      </span>
                      <span className="nom-liste">
                        {l.nom}
                        {l.mois && <small>{l.mois}</small>}
                        {(fermes.includes(rayonDe(l)) || fermes.includes(l.id)) && <small>Pas disponible</small>}
                      </span>
                      <span className="prix-liste">{fcfa(l.prix)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {panneau === "ingredients" && (
              <DetailsLatte
                latte={actif}
                lait={laitActif}
                ferme={ferme}
                quantite={quantite}
                onAjouter={() => { ajouterActif(); panneauRef.current?.close(); }}
              />
            )}
            {panneau === "faq" && (
              <div className="faq-boutique">
                <details>
                  <summary>Comment passer commande ?<IconePlus /></summary>
                  <p>Choisissez vos boissons et desserts, ajoutez-les au panier, indiquez votre quartier et votre heure, puis payez par Mobile Money.</p>
                </details>
                <details>
                  <summary>Où livrez-vous ?<IconePlus /></summary>
                  <p>À Cotonou et à Abomey-Calavi. Les frais varient selon le quartier, de {fcfa(LIVRAISON.mini)} à {fcfa(LIVRAISON.maxi)}.</p>
                </details>
                <details>
                  <summary>Quand arrive ma commande ?<IconePlus /></summary>
                  <p>Esther livre {HORAIRES_TEXTE}, en tournées à heure fixe. Vous choisissez votre heure en commandant. Les commandes d’une même zone partent ensemble, à Cotonou comme à Abomey-Calavi.</p>
                </details>
                <details>
                  <summary>Combien coûte la livraison ?<IconePlus /></summary>
                  <p>Les frais dépendent du quartier, de {fcfa(LIVRAISON.mini)} à {fcfa(LIVRAISON.maxi)}. Le prix exact s’affiche dès que vous choisissez votre quartier, avant le paiement.</p>
                </details>
                <details>
                  <summary>Quels moyens de paiement acceptez-vous ?<IconePlus /></summary>
                  <p>Le paiement se fait en ligne par Mobile Money MTN ou Moov, au moment de commander.</p>
                </details>
                <details>
                  <summary>Quel lait puis-je choisir ?<IconePlus /></summary>
                  <p>Pour les lattés, lait entier ou lait végétal. Les frappés sont au lait entier ; pour le Matcha Frappé, vous pouvez choisir le lait d’avoine. La crème (cold foam) contient du lait : avec le lait végétal ou d’avoine, vous pouvez la retirer. Le sucre se règle dans le panier.</p>
                </details>
                <details>
                  <summary>Comment commander pour un groupe ?<IconePlus /></summary>
                  <p>Les commandes de dix articles ou plus passent par la page dédiée.</p>
                  <Link href="/groupes" onClick={() => setPanneau(null)}>Commander pour un groupe</Link>
                </details>
                <details>
                  <summary>Comment suivre ma commande ?<IconePlus /></summary>
                  <p>Après le paiement, vous recevez un lien de suivi. La page indique quand Esther prépare la commande et quand le livreur part.</p>
                </details>
                <details>
                  <summary>Comment contacter Esther ?<IconePlus /></summary>
                  <p>Écrivez-lui sur Instagram.</p>
                  <a href="https://www.instagram.com/esther_is_cooking/" target="_blank" rel="noreferrer">@esther_is_cooking</a>
                </details>
                <button type="button" className="ajouter-panier bouton-panneau" onClick={() => setPanneau("lattes")}>Voir la carte</button>
              </div>
            )}
          </div>
        </dialog>
      )}

      {nombre > 0 && !ouvert && !compose && (
        <aside className="barre-panier" aria-label="Récapitulatif du panier">
          <p><span>{nombre} {nombre > 1 ? "articles" : "article"}</span><strong>{fcfa(total)}</strong></p>
          <button type="button" className="bouton-panier-bas" onClick={ouvrirCommande}>Voir le panier</button>
        </aside>
      )}

      {compose && (
        <Composer
          onFermer={() => setCompose(false)}
          onAjouter={(l) => { ajouter(l); setCompose(false); if (offre) setOuvert(true); }}
        />
      )}
      {ouvert && <Commande panier={panier} setPanier={setPanier} cadeau={offre} onFermer={() => { setOuvert(false); setOffre(false); }} />}
    </div>
  );
}

const prixAvec = (prix: number, lait: string) => prix + (LAITS.find((l) => l.id === lait)?.prix ?? 0);

// Le lait fait partie de la boisson : on montre le prix de chaque version, pas un « supplément ».
function ChoixLait({ laits, prix, lait, onChange, mousse, onMousse }: { laits: Option[]; prix: number; lait: string; onChange: (id: string) => void; mousse: string; onMousse: (id: string) => void }) {
  return (
    <div className="choix-lait">
      <div className="laits" role="group" aria-label="Quel lait ?">
        {laits.map((o) => (
          <button key={o.id} type="button" className={lait === o.id ? "lait lait-choisi" : "lait"} aria-pressed={lait === o.id} onClick={() => onChange(o.id)}>
            {o.nom} · {fcfa(prixAvec(prix, o.id))}
          </button>
        ))}
      </div>
      {lait !== "classique" && (
        <div className="laits" role="group" aria-label="Cold foam">
          {MOUSSES.map((o) => (
            <button key={o.id} type="button" className={mousse === o.id ? "lait lait-choisi" : "lait"} aria-pressed={mousse === o.id} onClick={() => onMousse(o.id)}>
              {o.nom}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function DetailsLatte({ latte, lait, ferme, quantite, onAjouter }: { latte: Latte; lait: string; ferme: boolean; quantite: number; onAjouter: () => void }) {
  return (
    <div className="details-latte">
      <div className="resume-latte">
        <Image src={`/produits/${photoDe(latte)}.webp`} alt="" width={GOBELET[photoDe(latte)] ?? 440} height={760} sizes="48px" />
        <div><strong>{latte.nom}</strong><span>{rayonDe(latte) === "dessert" ? "À l’unité" : CONTENANCE}</span></div>
      </div>
      <h3>La recette</h3>
      <p>{latte.texte}</p>
      <dl>
        <div><dt>Format</dt><dd>{rayonDe(latte) === "dessert" ? "À l’unité" : CONTENANCE}</dd></div>
        <div><dt>Caféine</dt><dd>{latte.cafe}</dd></div>
        <div><dt>Allergènes</dt><dd>{latte.allergenes.join(", ")}</dd></div>
      </dl>
      {rayonDe(latte) !== "dessert" && <p className="note-lait">La crème est incluse et contient du lait.{laitsDe(latte).length > 1 ? " Sans lait entier, vous pouvez la retirer." : ""}{laitsDe(latte).some((o) => o.id === "avoine") ? " L’avoine peut contenir du gluten." : ""}</p>}
      <button type="button" className="ajouter-panier bouton-details" onClick={onAjouter} disabled={ferme}>
        <span>{ferme ? "Pas disponible" : latte.libre ? "Composer mon latté" : quantite > 1 ? `Ajouter ${quantite} au panier` : "Ajouter au panier"}</span>
        {!latte.libre && !ferme && <strong>{fcfa(prixAvec(latte.prix, lait) * quantite)}</strong>}
      </button>
    </div>
  );
}

function Composer({ onFermer, onAjouter }: { onFermer: () => void; onAjouter: (l: Omit<Ligne, "cle">) => void }) {
  const latte = LATTES.find((l) => l.libre)!;
  const boite = useRef<HTMLDialogElement>(null);
  const [lait, setLait] = useState(["classique"]);
  const [sirops, setSirops] = useState<string[]>([]);
  const [supplements, setSupplements] = useState<string[]>([]);
  const [quantite, setQuantite] = useState(1);
  const ligne = { latte: latte.id, lait: lait[0], sirops, supplements, quantite };

  useEffect(() => { boite.current?.showModal(); }, []);

  return (
    <dialog ref={boite} className="feuille" onClose={onFermer} aria-labelledby="composer-titre">
      <form onSubmit={(e) => { e.preventDefault(); onAjouter(ligne); }}>
        <div className="feuille-tete">
          <h2 id="composer-titre">Votre latté</h2>
          <button type="button" className="lien" onClick={onFermer}>Fermer</button>
        </div>
        <div className="feuille-corps">
          <Choix titre="Le lait" nom="lait" options={laitsDe(latte)} valeur={lait} onChange={setLait} />
          <Choix titre={`Les sirops, ${MAX_SIROPS} au choix`} nom="sirop" options={SIROPS} valeur={sirops} multiple max={MAX_SIROPS} onChange={setSirops} />
          <Choix titre="Par-dessus, si vous voulez" nom="supplement" options={SUPPLEMENTS} valeur={supplements} multiple max={MAX_DESSUS} onChange={setSupplements} />
          <div className="quantite-composer"><span>Combien ?</span><Compteur nom="latté composé" valeur={quantite} onMoins={() => setQuantite((q) => Math.max(1, q - 1))} onPlus={() => setQuantite((q) => Math.min(20, q + 1))} /></div>
        </div>
        <div className="feuille-pied">
          <button className="bouton bouton-grand bouton-large" type="submit">Ajouter au panier · {fcfa(prixLigne({ cle: "", ...ligne }))}</button>
        </div>
      </form>
    </dialog>
  );
}

function Compteur({ nom, valeur, onMoins, onPlus }: { nom: string; valeur: number; onMoins: () => void; onPlus: () => void }) {
  return (
    <div className="compteur">
      <button type="button" aria-label={`Un ${nom} de moins`} disabled={valeur <= 1} onClick={onMoins}>−</button>
      <output aria-live="polite">{valeur}</output>
      <button type="button" aria-label={`Un ${nom} de plus`} onClick={onPlus}>+</button>
    </div>
  );
}

function Choix({ titre, nom, options, valeur, multiple, max, onChange }: {
  titre: string;
  nom: string;
  options: Option[];
  valeur: string[];
  multiple?: boolean;
  max?: number;
  onChange: (v: string[]) => void;
}) {
  return (
    <fieldset className="choix">
      <legend>{titre}</legend>
      <div className="choix-liste">
        {options.map((o) => {
          const coche = valeur.includes(o.id);
          const plein = !!max && max > 1 && !coche && valeur.length >= max;
          return (
            <label key={o.id} className={coche ? "option option-cochee" : plein ? "option option-pleine" : "option"}>
              <input
                type={multiple ? "checkbox" : "radio"}
                name={nom}
                checked={coche}
                disabled={plein}
                onChange={() => onChange(!multiple || (max === 1 && !coche) ? [o.id] : coche ? valeur.filter((v) => v !== o.id) : [...valeur, o.id])}
              />
              {o.nom}{o.prix ? ` +${fcfa(o.prix)}` : ""}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function titrePanneau(panneau: Exclude<Panneau, null>, nom: string) {
  if (panneau === "menu") return "Menu";
  if (panneau === "faq") return "Questions";
  if (panneau === "lattes") return "La carte";
  if (panneau === "ingredients") return "Dedans";
  return nom;
}

function IconePanier() {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 8h14l1 12H4L5 8Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>;
}

function IconeMenu() {
  return <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>;
}

function IconeFleche({ direction }: { direction: "gauche" | "droite" }) {
  return <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={direction === "gauche" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"}/></svg>;
}

function IconePlus() {
  return <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M12 5v14M5 12h14"/></svg>;
}

function IconeFermer() {
  return <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg>;
}
