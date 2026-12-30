"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import "./Boutique.css";
import BadgeEsther from "./BadgeEsther";
import { INGREDIENTS } from "@/lib/ingredients";
import Commande from "./Commande";
import { mesurer } from "@/lib/mesure";
import {
  CONTENANCE,
  CREME,
  LAITS,
  MOUSSES,
  CARTE,
  LATTES,
  LIVRAISON,
  HORAIRES_TEXTE,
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

type Panneau = "menu" | "lattes" | "histoire" | "faq" | "ingredients" | null;

// Hauteur des ingrédients pour une largeur de 400 px, largeur des gobelets pour une hauteur de 760 px.
const DIMENSIONS: Record<string, number> = {
  banane: 338, cafe: 461, cannelle: 445, caramel: 663, creme: 367, erable: 373, glacon: 250,
  matcha: 195, "pain-perdu": 335, speculoos: 345, "sucre-roux": 215, ube: 195, vanille: 233,
};
const GOBELET: Record<string, number> = {
  "banana-bread": 438, "brown-sugar-shaken-espresso": 437, "cinnamon-roll": 448, compose: 434,
  "cookies-butter-cloud": 445, "french-toast": 441, matcha: 448, ube: 483,
};

export default function Boutique() {
  const [latte, setLatte] = useState(0);
  const [quantite, setQuantite] = useState(1);
  const [lait, setLait] = useState("classique");
  const [mousse, setMousse] = useState("avec");
  const sansMousse = lait === "vegetal" && mousse === "sans" ? ("sans" as const) : undefined;
  const [panneau, setPanneau] = useState<Panneau>(null);
  const [panier, setPanier] = useState<Ligne[]>([]);
  const [compose, setCompose] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [charge, setCharge] = useState(false);
  const [offre, setOffre] = useState(false);
  const [suivi, setSuivi] = useState<string | null>(null);
  const [derniere, setDerniere] = useState<Ligne[]>([]);
  const panneauRef = useRef<HTMLDialogElement>(null);
  const glisse = useRef<{ x: number; id: number; dx: number } | null>(null);
  const [sens, setSens] = useState(1);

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

  const choisir = (index: number) => {
    if (index !== latte) setSens(index > latte ? 1 : -1);
    setLatte(index);
    setQuantite(1);
  };

  // Un pas vers le latté suivant (1) ou précédent (-1) : flèches, glissement, clavier.
  const pas = useCallback((delta: number) => {
    setSens(delta);
    setLatte((l) => (l + delta + CARTE.length) % CARTE.length);
    setQuantite(1);
  }, []);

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

  const debutGlisse = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    glisse.current = { x: e.clientX, id: e.pointerId, dx: 0 };
    e.currentTarget.setPointerCapture(e.pointerId);
    e.currentTarget.classList.add("en-glisse");
  };

  const bouge = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = glisse.current;
    if (g && g.id === e.pointerId) {
      g.dx = e.clientX - g.x;
      e.currentTarget.style.setProperty("--glisse", `${g.dx}px`);
    }
  };

  const finGlisse = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = glisse.current;
    if (!g || g.id !== e.pointerId) return;
    glisse.current = null;
    e.currentTarget.classList.remove("en-glisse");
    e.currentTarget.style.setProperty("--glisse", "0px");
    if (g.dx < -60) pas(1);
    else if (g.dx > 60) pas(-1);
  };

  const ajouterActif = () => {
    if (actif.libre) {
      setCompose(true);
      return;
    }
    ajouter({ latte: actif.id, lait, sirops: [], supplements: [], quantite, mousse: sansMousse });
    mesurer(`ajout:${actif.id}`);
    setQuantite(1);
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
    const ligne = { latte: actif.id, lait, sirops: [], supplements: [], quantite: 1, mousse: sansMousse };
    setPanier([{ ...ligne, cle: cleLigne(ligne) }]);
    setOuvert(true);
  };

  return (
    <div className="boutique" style={{ "--fond-latte": actif.fond, "--teinte-latte": actif.teinte } as React.CSSProperties}>
      <header className="entete-boutique">
        <a className="logo-boutique" href="#haut" aria-label="The Latte Society, accueil">
          <Image src="/logo/script-brun.png" alt="Esther is cooking" width={600} height={357} priority />
        </a>
        <nav className="nav-entete" aria-label="Rubriques">
          <button type="button" onClick={() => setPanneau("lattes")}>Lattés</button>
          <button type="button" onClick={() => setPanneau("histoire")}>Notre histoire</button>
          <button type="button" onClick={() => setPanneau("faq")}>Questions</button>
        </nav>
        <div className="actions-entete">
          <button className="bouton-panier" type="button" onClick={ouvrirCommande} aria-label={`Ouvrir le panier, ${nombre} lattés`}>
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
        <section className="produit" aria-labelledby="nom-latte">
          <div
            className="image-produit"
            style={{ "--sens": sens } as React.CSSProperties}
            onPointerDown={debutGlisse}
            onPointerMove={bouge}
            onPointerUp={finGlisse}
            onPointerCancel={finGlisse}
            onDragStart={(e) => e.preventDefault()}
          >
            {/* Tous les gobelets restent montés : changer de latté ne recharge rien, il n'y a plus de blanc. */}
            {CARTE.map((l, index) => (
              <div key={l.id} className={index === latte ? "scene-latte scene-active" : "scene-latte"} aria-hidden={index !== latte}>
                {(INGREDIENTS[l.id] ?? []).map((g, n) => (
                  <Image
                    key={g.nom + n}
                    className="ingredient-flottant"
                    src={`/ingredients/photo/${g.nom}.webp`}
                    alt=""
                    width={400}
                    height={DIMENSIONS[g.nom] ?? 400}
                    sizes="(max-width: 760px) 26vw, 13vw"
                    loading="eager"
                    style={{ "--x": `${g.x}%`, "--y": `${g.y}%`, "--l": `${g.l}%`, "--r": `${g.r}deg`, "--d": `${n * 70}ms` } as React.CSSProperties}
                  />
                ))}
                <Image
                  className="gobelet-produit"
                  src={`/lattes/photo/${l.id}.webp`}
                  alt={index === latte ? `${l.nom}, latté glacé préparé par Esther` : ""}
                  width={GOBELET[l.id] ?? 440}
                  height={760}
                  preload={index === latte}
                  loading="eager"
                  sizes="(max-width: 760px) 52vw, 26vw"
                />
              </div>
            ))}
            <BadgeEsther />
          </div>

          <div className="choix-lattes" aria-label="Choisir un latté">
            <button className="fleche-latte" type="button" aria-label="Latté précédent" onClick={() => pas(-1)}>
              <IconeFleche direction="gauche" />
            </button>
            <div className="rail-lattes">
              {CARTE.map((l, index) => (
                <button
                  key={l.id}
                  type="button"
                  className={index === latte ? "vignette-latte vignette-active" : "vignette-latte"}
                  aria-label={`Choisir ${l.nom}${l.mois ? `, ${l.mois}` : ""}`}
                  aria-pressed={index === latte}
                  onClick={() => choisir(index)}
                >
                  <Image src={`/lattes/photo/${l.id}.webp`} alt="" width={GOBELET[l.id] ?? 440} height={760} sizes="40px" />
                </button>
              ))}
            </div>
            <button className="fleche-latte" type="button" aria-label="Latté suivant" onClick={() => pas(1)}>
              <IconeFleche direction="droite" />
            </button>
          </div>

          <div className="fiche-produit">
            <p className="format-produit">Latté glacé · {CONTENANCE} · {CREME}</p>
            <h1 id="nom-latte">{actif.nom}</h1>
            {actif.mois && <p className="mois-produit">{actif.mois}</p>}
            {actif.base && <p className="base-produit">{actif.base}</p>}
            <p className="description-produit">{actif.texte}</p>
            <button className="lien-details" type="button" onClick={() => setPanneau("ingredients")}>
              <IconePlus /> Ingrédients et allergènes
            </button>
            {!actif.libre && <ChoixLait prix={actif.prix} lait={lait} onChange={setLait} mousse={mousse} onMousse={setMousse} />}
            <div className="achat-produit">
              {!actif.libre && (
                <div className="quantite-produit" role="group" aria-label="Quantité">
                  <button type="button" aria-label={`Un ${actif.nom} de moins`} disabled={quantite <= 1} onClick={() => setQuantite((q) => Math.max(1, q - 1))}>−</button>
                  <output aria-live="polite">{quantite}</output>
                  <button type="button" aria-label={`Un ${actif.nom} de plus`} onClick={() => setQuantite((q) => Math.min(20, q + 1))}>+</button>
                </div>
              )}
              <button className="ajouter-panier" type="button" onClick={ajouterActif}>
                <span>{actif.libre ? "Composer mon latté" : "Ajouter au panier"}</span>
                {!actif.libre && <strong>{fcfa(prixAvec(actif.prix, lait) * quantite)}</strong>}
              </button>
            </div>
            <p className="livraison-courte">Tournées à heure fixe · {fcfa(LIVRAISON.mini)} à {fcfa(LIVRAISON.maxi)} · MTN ou Moov Money</p>
          </div>
        </section>

        <section className="raccourcis-boutique" aria-label="Autres informations">
          <button type="button" onClick={() => setPanneau("histoire")}>L’histoire d’Esther</button>
          <button type="button" onClick={() => setPanneau("faq")}>Questions fréquentes</button>
          <Link href="/groupes">Bureaux et fêtes</Link>
          <button type="button" onClick={offrirActif}>Offrir ce latté</button>
          {suivi && <Link href={`/suivi?c=${suivi}`}>Suivre ma commande</Link>}
          {derniere.length > 0 && (
            <button type="button" onClick={() => { setPanier(derniere); setOuvert(true); }}>
              Recommander la même chose
            </button>
          )}
        </section>
      </main>

      <footer className="pied-boutique">
        <div><p>The Latte Society · Cotonou</p><p>Préparé à la commande par Esther</p></div>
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
            {panneau === "lattes" && <span className="pastille-titre" aria-label={`${CARTE.length} lattés`}>{CARTE.length}</span>}
            <button type="button" className="fermer-panneau" aria-label="Fermer" onClick={() => panneauRef.current?.close()}>
              <IconeFermer />
            </button>
          </div>
          <div className="panneau-contenu">
            {panneau === "menu" && (
              <nav className="liens-menu" aria-label="Menu principal">
                <button type="button" onClick={() => setPanneau("lattes")}>Les lattés</button>
                <button type="button" onClick={() => setPanneau("histoire")}>L’histoire d’Esther</button>
                <button type="button" onClick={() => setPanneau("faq")}>Questions fréquentes</button>
                <button type="button" onClick={ouvrirCommande}>Mon panier ({nombre})</button>
                <Link href="/groupes" onClick={() => setPanneau(null)}>Bureaux et fêtes</Link>
                <button type="button" onClick={offrirActif}>Offrir ce latté</button>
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
                        <Image src={`/lattes/photo/${l.id}.webp`} alt="" width={GOBELET[l.id] ?? 440} height={760} sizes="44px" />
                      </span>
                      <span className="nom-liste">
                        {l.nom}
                        {l.mois && <small>{l.mois}</small>}
                      </span>
                      <span className="prix-liste">{fcfa(l.prix)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {panneau === "histoire" && (
              <div className="histoire-boutique">
                {/* Trois gobelets posés sur un bloc de couleur, comme une vitrine. */}
                <div className="vitrine-histoire" aria-hidden="true">
                  {["banana-bread", "cookies-butter-cloud", "brown-sugar-shaken-espresso"].map((id) => (
                    <Image key={id} src={`/lattes/photo/${id}.webp`} alt="" width={GOBELET[id] ?? 440} height={760} sizes="(max-width: 700px) 30vw, 150px" />
                  ))}
                </div>
                <h3>Des lattés faits à la main, à Cotonou.</h3>
                <p>The Latte Society, c’est la carte de lattés glacés d’Esther. Chaque boisson est préparée au moment de la commande : banana bread, spéculoos ou sucre roux.</p>
                <p>Vous choisissez votre latté, Esther le prépare, et il arrive frais chez vous à Cotonou ou à Abomey-Calavi.</p>
                <button type="button" className="ajouter-panier bouton-panneau" onClick={() => setPanneau("lattes")}>Découvrir les lattés</button>
              </div>
            )}
            {panneau === "ingredients" && (
              <DetailsLatte
                latte={actif}
                lait={lait}
                onAjouter={() => { ajouterActif(); panneauRef.current?.close(); }}
              />
            )}
            {panneau === "faq" && (
              <div className="faq-boutique">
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
                  <p>Les frais dépendent du quartier, de {fcfa(LIVRAISON.mini)} à {fcfa(LIVRAISON.maxi)}. Le prix exact apparaît dans le panier avant le paiement.</p>
                </details>
                <details>
                  <summary>Quels moyens de paiement acceptez-vous ?<IconePlus /></summary>
                  <p>Le paiement se fait en ligne par Mobile Money MTN ou Moov, au moment de commander.</p>
                </details>
                <details>
                  <summary>Quel lait puis-je choisir ?<IconePlus /></summary>
                  <p>Lait entier, ou lait d’avoine pour les intolérants au lactose : le prix de chaque boisson s’affiche au choix. La crème (cold foam) contient du lait : avec l’avoine, vous pouvez la retirer. Le sucre se règle dans le panier.</p>
                </details>
                <details>
                  <summary>Comment commander pour un groupe ?<IconePlus /></summary>
                  <p>Les commandes de dix lattés ou plus passent par la page dédiée.</p>
                  <Link href="/groupes" onClick={() => setPanneau(null)}>Commander pour un groupe</Link>
                </details>
                <details>
                  <summary>Comment suivre ma commande ?<IconePlus /></summary>
                  <p>Après le paiement, vous recevez un lien de suivi. La page indique quand Esther prépare la commande et quand le livreur part.</p>
                </details>
                <button type="button" className="ajouter-panier bouton-panneau" onClick={() => setPanneau("lattes")}>Voir les lattés</button>
              </div>
            )}
          </div>
        </dialog>
      )}

      {nombre > 0 && !ouvert && !compose && (
        <aside className="barre-panier" aria-label="Récapitulatif du panier">
          <p><span>{nombre} {nombre > 1 ? "lattés" : "latté"}</span><strong>{fcfa(total)}</strong></p>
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
function ChoixLait({ prix, lait, onChange, mousse, onMousse }: { prix: number; lait: string; onChange: (id: string) => void; mousse: string; onMousse: (id: string) => void }) {
  return (
    <div className="choix-lait">
      <div className="laits" role="group" aria-label="Quel lait ?">
        {LAITS.map((o) => (
          <button key={o.id} type="button" className={lait === o.id ? "lait lait-choisi" : "lait"} aria-pressed={lait === o.id} onClick={() => onChange(o.id)}>
            {o.nom} · {fcfa(prixAvec(prix, o.id))}
          </button>
        ))}
      </div>
      {lait === "vegetal" && (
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

function DetailsLatte({ latte, lait, onAjouter }: { latte: Latte; lait: string; onAjouter: () => void }) {
  return (
    <div className="details-latte">
      <div className="resume-latte">
        <Image src={`/lattes/photo/${latte.id}.webp`} alt="" width={GOBELET[latte.id] ?? 440} height={760} sizes="48px" />
        <div><strong>{latte.nom}</strong><span>{CONTENANCE}</span></div>
      </div>
      <h3>La recette</h3>
      <p>{latte.texte}</p>
      <dl>
        <div><dt>Format</dt><dd>{CONTENANCE}</dd></div>
        <div><dt>Caféine</dt><dd>{latte.cafe}</dd></div>
        <div><dt>Allergènes</dt><dd>{latte.allergenes.join(", ")}</dd></div>
      </dl>
      <p className="note-lait">La crème est incluse et contient du lait. Avec le lait d’avoine, vous pouvez la retirer. L’avoine peut contenir du gluten.</p>
      <button type="button" className="ajouter-panier bouton-details" onClick={onAjouter}>
        <span>{latte.libre ? "Composer mon latté" : "Ajouter au panier"}</span>
        {!latte.libre && <strong>{fcfa(prixAvec(latte.prix, lait))}</strong>}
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
          <Choix titre="Le lait" nom="lait" options={LAITS} valeur={lait} onChange={setLait} />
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
  if (panneau === "histoire") return "Notre histoire";
  if (panneau === "faq") return "Questions";
  if (panneau === "lattes") return "Lattés";
  if (panneau === "ingredients") return "Ingrédients et allergènes";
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
