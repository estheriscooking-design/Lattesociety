"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import Tournees from "@/components/Tournees";
import { mesurer } from "@/lib/mesure";
import { verifierEnFrancais } from "@/lib/formulaire";
import Link from "next/link";
import {
  laitsDe,
  MOUSSES,
  LATTES,
  MINI_GROUPE,
  QUARTIERS,
  SUCRES,
  cleLigne,
  detailLigne,
  fcfa,
  heureEnClair,
  jourEnClair,
  prixLigne,
  type Ligne,
} from "@/lib/carte";

type Etape = "panier" | "livraison" | "recap";

const provenance = () => {
  try {
    return sessionStorage.getItem("latte-society-source") ?? "direct";
  } catch {
    return "direct";
  }
};

export default function Commande({
  panier,
  setPanier,
  cadeau = false,
  onFermer,
}: {
  panier: Ligne[];
  setPanier: React.Dispatch<React.SetStateAction<Ligne[]>>;
  cadeau?: boolean; // le client vient de la section « offrir »
  onFermer: () => void;
}) {
  const boite = useRef<HTMLDialogElement>(null);
  const [etape, setEtape] = useState<Etape>("panier");
  const [f, setF] = useState(() => {
    // Les coordonnées de la dernière commande reviennent toutes seules
    let garde = { nom: "", telephone: "", quartier: "", lieu: "" };
    try {
      garde = {
        ...garde,
        ...JSON.parse(localStorage.getItem("latte-society-coordonnees") ?? "{}"),
      };
    } catch {}
    let brouillon = {};
    try {
      brouillon = JSON.parse(sessionStorage.getItem("latte-society-brouillon") ?? "{}");
    } catch {}
    const depart = {
      nom: garde.nom,
      telephone: garde.telephone,
      cadeau,
      pourNom: "",
      pourTelephone: "",
      mot: "",
      quartier: QUARTIERS.some((q) => q.nom === garde.quartier)
        ? garde.quartier
        : "",
      lieu: garde.lieu,
      remarque: "",
      quand: "plus-tard",
      jour: "",
      heure: "",
    };
    return { ...depart, ...brouillon, cadeau: cadeau || (brouillon as { cadeau?: boolean }).cadeau || false };
  });
  useEffect(() => {
    try {
      sessionStorage.setItem("latte-society-brouillon", JSON.stringify(f));
    } catch {}
  }, [f]);
  const [panne, setPanne] = useState(false);
  // On le dit dès le panier, pas à la fin du parcours
  useEffect(() => {
    fetch("/api/creneaux", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quartier: QUARTIERS[0].nom }),
    })
      .then((r) => setPanne(!r.ok))
      .catch(() => {});
  }, []);
  // La carte de la Society pour ce numéro : où elle en est, et le latté offert s'il y en a un
  const [carte, setCarte] = useState<{
    tampons: number;
    sur: number;
    remise: number;
  } | null>(null);
  const voirRecap = async () => {
    setCarte(null);
    setEtape("recap");
    const r = await fetch("/api/carte", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...f, lignes: panier }),
    }).catch(() => null);
    if (r?.ok) setCarte(await r.json());
  };
  const champ = (k: keyof typeof f) => ({
    value: f[k] as string,
    onChange: (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >,
    ) => setF((x) => ({ ...x, [k]: e.target.value })),
  });

  useEffect(() => {
    boite.current?.showModal();
  }, []);

  const total = panier.reduce((s, l) => s + prixLigne(l), 0);
  const [envoi, setEnvoi] = useState(false);
  const [refus, setRefus] = useState("");
  // Envoie la commande au serveur, qui recalcule le prix et renvoie l'adresse où payer
  const payer = async () => {
    setEnvoi(true);
    setRefus("");
    try {
      const r = await fetch("/api/commandes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...f, lignes: panier, source: provenance() }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erreur);
      try {
        localStorage.setItem("latte-society-derniere", JSON.stringify(panier));
        if (!f.cadeau)
          localStorage.setItem(
            "latte-society-coordonnees",
            JSON.stringify({
              nom: f.nom,
              telephone: f.telephone,
              quartier: f.quartier,
              lieu: f.lieu,
            }),
          );
        else
          localStorage.setItem(
            "latte-society-coordonnees",
            JSON.stringify({ nom: f.nom, telephone: f.telephone }),
          );
      } catch {}
      window.location.href = j.url;
    } catch (e) {
      setRefus(
        e instanceof Error && e.message
          ? e.message
          : "La commande n’est pas partie. Vérifiez votre connexion et réessayez.",
      );
      setEnvoi(false);
    }
  };

  const frais = QUARTIERS.find((q) => q.nom === f.quartier)?.frais ?? 0;
  const remise = carte?.remise ?? 0;
  const erreur =
    f.quartier && !(f.jour && f.heure)
      ? "Choisissez une heure de livraison."
      : null;
  const changer = (cle: string, d: number) =>
    setPanier((p) =>
      p.flatMap((l) =>
        l.cle !== cle
          ? [l]
          : l.quantite + d < 1
            ? []
            : [{ ...l, quantite: l.quantite + d }],
      ),
    );

  const changerLait = (cle: string, lait: string) =>
    setPanier((p) => {
      const ligne = p.find((l) => l.cle === cle);
      if (!ligne || ligne.lait === lait) return p;
      const mousse = lait !== "classique" ? ligne.mousse : undefined;
      const nouvelle = { ...ligne, lait, mousse, cle: cleLigne({ ...ligne, lait, mousse }) };
      const jumelle = p.find((l) => l.cle === nouvelle.cle);
      if (jumelle)
        return p.flatMap((l) =>
          l.cle === cle
            ? []
            : l.cle === nouvelle.cle
              ? [{ ...l, quantite: l.quantite + ligne.quantite }]
              : [l],
        );
      return p.map((l) => (l.cle === cle ? nouvelle : l));
    });

  const changerMousse = (cle: string, choix: string) =>
    setPanier((p) => {
      const ligne = p.find((l) => l.cle === cle);
      const mousse = choix === "sans" ? ("sans" as const) : undefined;
      if (!ligne || ligne.mousse === mousse) return p;
      const nouvelle = { ...ligne, mousse, cle: cleLigne({ ...ligne, mousse }) };
      if (p.some((l) => l.cle === nouvelle.cle))
        return p.flatMap((l) =>
          l.cle === cle ? [] : l.cle === nouvelle.cle ? [{ ...l, quantite: l.quantite + ligne.quantite }] : [l],
        );
      return p.map((l) => (l.cle === cle ? nouvelle : l));
    });

  const changerSucre = (cle: string, choix: string) =>
    setPanier((p) => {
      const ligne = p.find((l) => l.cle === cle);
      const sucre = choix === "moins" ? ("moins" as const) : undefined;
      if (!ligne || ligne.sucre === sucre) return p;
      const nouvelle = { ...ligne, sucre, cle: cleLigne({ ...ligne, sucre }) };
      if (p.some((l) => l.cle === nouvelle.cle))
        return p.flatMap((l) =>
          l.cle === cle ? [] : l.cle === nouvelle.cle ? [{ ...l, quantite: l.quantite + ligne.quantite }] : [l],
        );
      return p.map((l) => (l.cle === cle ? nouvelle : l));
    });

  const ville = QUARTIERS.find((q) => q.nom === f.quartier)?.ville;
  useEffect(() => {
    if (ville && etape === "livraison") mesurer(`zone:${ville}`);
  }, [ville, etape]);

  const gobelets = panier.reduce((n, l) => n + l.quantite, 0);
  const large = etape !== "panier"; // sur ordinateur, le reçu se tient à côté du formulaire
  const premier = LATTES.find((x) => x.id === panier[0]?.latte);
  const recu = (
    <Recu
      panier={panier}
      total={total}
      frais={frais}
      quartier={f.quartier}
      remise={remise}
      final={etape === "recap"}
      livraison={
        etape === "recap" ? (
          <div className="recu-livraison">
            <p>
              {f.cadeau ? `Pour ${f.pourNom}, de la part de ${f.nom}.` : `Pour ${f.nom}.`}{" "}
              {jourEnClair(f.jour)}, vers {heureEnClair(f.heure)}.
            </p>
            <p>{f.lieu}</p>
            {f.remarque && <p>Remarque : {f.remarque}</p>}
            {f.cadeau && f.mot && <p className="mot">« {f.mot} »</p>}
          </div>
        ) : null
      }
      carte={
        etape === "recap" && carte && remise === 0 ? (
          <p className="recu-carte">
            Carte de la Society : {carte.tampons} article{carte.tampons > 1 ? "s" : ""} sur {carte.sur}. Le dixième est offert.
          </p>
        ) : null
      }
    />
  );

  return (
    <dialog
      ref={boite}
      className={large ? "feuille feuille-cote feuille-large" : "feuille feuille-cote"}
      onClose={onFermer}
      aria-labelledby="commande-titre"
    >
      <div className="colonne-commande">
        <div className="feuille-tete">
          <h2 id="commande-titre">
            {etape === "panier" ? "Mon panier" : etape === "livraison" ? "Commander" : "Récapitulatif"}
          </h2>
          {etape === "panier" && gobelets > 0 && (
            <span className="pastille-titre" aria-label={`${gobelets} article${gobelets > 1 ? "s" : ""}`}>{gobelets}</span>
          )}
          <button type="button" className="fermer-panneau" aria-label="Fermer" onClick={onFermer}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
          </button>
        </div>

        {etape !== "panier" && (
          <nav className="etapes-commande" aria-label="Étapes de commande">
            {([
              ["panier", "Panier"],
              ["livraison", "Livraison"],
              ["recap", "Récapitulatif"],
            ] as const).map(([id, titre], index) => {
              const active = ["panier", "livraison", "recap"].indexOf(etape);
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={etape === id ? "step" : undefined}
                  className={index < active ? "etape-commande faite" : index === active ? "etape-commande active" : "etape-commande"}
                  disabled={index >= active}
                  onClick={() => setEtape(id)}
                >
                  <span>{index + 1}</span>{titre}
                </button>
              );
            })}
          </nav>
        )}

        {etape === "panier" && (
          <>
            <div className="feuille-corps">
              {panne && panier.length > 0 && (
                <p className="erreur" role="alert">
                  La commande en ligne est momentanément indisponible. Votre panier est gardé, revenez un peu plus tard.
                </p>
              )}
              {panier.length === 0 && (
                <p>Votre panier est vide. Ajoutez un article de la carte.</p>
              )}
              <ul className="lignes-panier">
                {panier.map((l) => {
                  const latte = LATTES.find((x) => x.id === l.latte);
                  if (!latte) return null;
                  return (
                    <li key={l.cle} className="ligne-panier">
                      <span className="vignette-liste" style={{ background: latte.fond }}>
                        <Image src={`/lattes/photo/${latte.photo ?? latte.id}.webp`} alt="" width={440} height={760} sizes="44px" />
                      </span>
                      <div className="ligne-texte">
                        <strong>{latte.nom}</strong>
                        {detailLigne(l, false) && <span>{detailLigne(l, false)}</span>}
                        {laitsDe(latte).length > 0 && <span className="laits" role="group" aria-label={`Lait du ${latte.nom}`}>
                          {laitsDe(latte).map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              className={l.lait === o.id ? "lait lait-choisi" : "lait"}
                              aria-pressed={l.lait === o.id}
                              onClick={() => changerLait(l.cle, o.id)}
                            >
                              {o.nom} · {fcfa(latte.prix + (o.prix ?? 0))}
                            </button>
                          ))}
                        </span>}
                        {l.lait !== "classique" && !latte.libre && (
                          <span className="laits" role="group" aria-label={`Cold foam du ${latte.nom}`}>
                            {MOUSSES.map((o) => (
                              <button
                                key={o.id}
                                type="button"
                                className={(l.mousse ?? "avec") === o.id ? "lait lait-choisi" : "lait"}
                                aria-pressed={(l.mousse ?? "avec") === o.id}
                                onClick={() => changerMousse(l.cle, o.id)}
                              >
                                {o.nom}
                              </button>
                            ))}
                          </span>
                        )}
                        <span className="laits" role="group" aria-label={`Sucre du ${latte.nom}`}>
                          {SUCRES.map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              className={(l.sucre ?? "normal") === o.id ? "lait lait-choisi" : "lait"}
                              aria-pressed={(l.sucre ?? "normal") === o.id}
                              onClick={() => changerSucre(l.cle, o.id)}
                            >
                              {o.nom}
                            </button>
                          ))}
                        </span>
                        <span className="actions-ligne">
                          <span className="compteur compteur-doux">
                            <button type="button" aria-label={`Un ${latte.nom} de moins`} onClick={() => changer(l.cle, -1)}>−</button>
                            <output>{l.quantite}</output>
                            <button type="button" aria-label={`Un ${latte.nom} de plus`} onClick={() => changer(l.cle, 1)}>+</button>
                          </span>
                          <button
                            type="button"
                            className="retirer-ligne"
                            aria-label={`Retirer ${latte.nom} du panier`}
                            onClick={() => setPanier((p) => p.filter((x) => x.cle !== l.cle))}
                          >
                            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>
                          </button>
                        </span>
                      </div>
                      <span className="prix-liste">{fcfa(prixLigne(l))}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div className="feuille-pied">
              {panier.length > 0 && (
                <>
                  <p className="total">
                    <span>Sous-total</span>
                    <strong>{fcfa(total)}</strong>
                  </p>
                  {gobelets >= MINI_GROUPE ? (
                    <>
                      <p>À partir de {MINI_GROUPE} articles, c’est une commande de groupe : la veille au plus tard, avec sa propre livraison.</p>
                      <Link className="bouton bouton-grand bouton-large" href="/groupes" onClick={onFermer}>
                        Commander pour un groupe
                      </Link>
                    </>
                  ) : (
                    <button className="bouton bouton-grand bouton-large bouton-commander" disabled={panne} onClick={() => setEtape("livraison")}>
                      Commander
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                    </button>
                  )}
                </>
              )}
              <button type="button" className="lien" onClick={onFermer}>
                Continuer mes achats
              </button>
            </div>
          </>
        )}

        {etape === "livraison" && (
          <form
            {...verifierEnFrancais}
            onSubmit={(e) => {
              e.preventDefault();
              if (!erreur && !panne) voirRecap();
            }}
          >
            <div className="feuille-corps">
              <fieldset className="bloc-commande">
                <legend>Contact</legend>
                <div className="deux-champs">
                  <label className="champ">
                    Votre nom
                    <input required autoComplete="name" {...champ("nom")} />
                  </label>
                  <label className="champ">
                    Votre numéro
                    <input required type="tel" inputMode="tel" autoComplete="tel" placeholder="01 00 00 00 00" {...champ("telephone")} />
                  </label>
                </div>
                <label className="case">
                  <input type="checkbox" checked={f.cadeau} onChange={(e) => setF((x) => ({ ...x, cadeau: e.target.checked }))} />
                  C’est un cadeau pour quelqu’un
                </label>
                {f.cadeau && (
                  <>
                    <label className="champ">
                      Le nom de la personne
                      <input required {...champ("pourNom")} />
                    </label>
                    <label className="champ">
                      Son numéro, pour que le livreur la joigne
                      <input required type="tel" inputMode="tel" {...champ("pourTelephone")} />
                    </label>
                    <label className="champ">
                      Votre mot
                      <textarea rows={3} maxLength={240} placeholder="Bon courage pour ton examen." {...champ("mot")} />
                    </label>
                  </>
                )}
              </fieldset>

              <fieldset className="bloc-commande">
                <legend>Réception</legend>
                {/* Le retrait sur place attend l'adresse et les horaires d'Esther : il est affiché, pas encore ouvert. */}
                <div className="mode-reception" role="group" aria-label="Mode de réception">
                  <button type="button" className="mode mode-choisi" aria-pressed="true">
                    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><path d="M9 17h6l-3-7H8M15 6h3l3 11" /></svg>
                    Livraison
                  </button>
                  <button type="button" className="mode" disabled aria-describedby="retrait-bientot">
                    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10h16l-1 10H5L4 10Z" /><path d="M3 10l2-5h14l2 5M10 20v-5h4v5" /></svg>
                    Retrait
                    <small id="retrait-bientot">Bientôt</small>
                  </button>
                </div>
                <label className="champ">
                  Le quartier
                  <select required {...champ("quartier")}>
                    <option value="">Choisissez votre quartier</option>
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
                    placeholder="Rue et repères : la pharmacie en face, le portail vert, le bureau au 2e étage."
                    {...champ("lieu")}
                  />
                </label>
                <label className="champ">
                  Remarque (facultatif)
                  <textarea rows={2} maxLength={300} placeholder="Bureau, plusieurs personnes : qui prend quoi." {...champ("remarque")} />
                </label>
                <Tournees
                  quartier={f.quartier}
                  gobelets={gobelets}
                  jour={f.jour}
                  heure={f.heure}
                  onChoisir={(jour, heure) => setF((x) => ({ ...x, jour, heure }))}
                onPanne={setPanne}
                />
              </fieldset>

              <fieldset className="bloc-commande">
                <legend>Paiement</legend>
                <p className="note-paiement">Mobile Money MTN ou Moov, sur la page sécurisée de FedaPay, après le récapitulatif.</p>
              </fieldset>
              {erreur && !panne && (
                <p className="erreur" role="alert">
                  {erreur}
                </p>
              )}
            </div>
            <div className="feuille-pied">
              <button className="bouton bouton-grand bouton-large" type="submit" disabled={panne}>
                {panne ? "Commande indisponible pour le moment" : `Voir le récapitulatif · ${fcfa(total + frais)}`}
              </button>
              <button type="button" className="lien" onClick={() => setEtape("panier")}>
                Revenir au panier
              </button>
            </div>
          </form>
        )}

        {etape === "recap" && (
          <>
            <div className="feuille-corps recap-seul">{recu}</div>
            <div className="feuille-pied">
              <button type="button" className="bouton bouton-grand bouton-large" disabled={envoi} onClick={payer}>
                {envoi ? "Un instant…" : `Payer ${fcfa(total + frais - remise)}`}
              </button>
              {refus && (
                <p className="erreur" role="alert">
                  {refus}
                </p>
              )}
              <button type="button" className="lien" onClick={() => setEtape("livraison")}>
                Modifier la livraison
              </button>
            </div>
          </>
        )}
      </div>

      {large && (
        <aside className="cote-recu" aria-label="Votre commande" style={{ background: premier?.fond }}>
          {premier && (
            <Image className="produit-recu" src={`/lattes/photo/${premier.photo ?? premier.id}.webp`} alt="" width={440} height={760} sizes="160px" />
          )}
          {recu}
        </aside>
      )}
    </dialog>
  );
}

// Le ticket : ce qui est commandé, puis ce qui est dû. Il se met à jour pendant qu'on remplit.
function Recu({
  panier,
  total,
  frais,
  quartier,
  remise,
  final,
  livraison,
  carte,
}: {
  panier: Ligne[];
  total: number;
  frais: number;
  quartier: string;
  remise: number;
  final: boolean;
  livraison: React.ReactNode;
  carte: React.ReactNode;
}) {
  return (
    <article className="recu" aria-label={final ? "Votre reçu" : "Récapitulatif en direct"}>
      <header className="recu-tete">
        <strong>The Latte Society</strong>
        <span>Récapitulatif</span>
      </header>
      <ul className="recu-lignes">
        {panier.map((l) => (
          <li key={l.cle}>
            <span>
              <strong>
                {l.quantite} × {LATTES.find((x) => x.id === l.latte)?.nom}
              </strong>
              <small>{detailLigne(l)}</small>
            </span>
            <span>{fcfa(prixLigne(l))}</span>
          </li>
        ))}
      </ul>
      <dl className="recu-totaux">
        <div>
          <dt>Sous-total</dt>
          <dd>{fcfa(total)}</dd>
        </div>
        <div>
          <dt>{quartier ? `Livraison, ${quartier}` : "Livraison"}</dt>
          <dd>{quartier ? fcfa(frais) : "selon le quartier"}</dd>
        </div>
        {remise > 0 && (
          <div>
            <dt>Carte de la Society, article offert</dt>
            <dd>− {fcfa(remise)}</dd>
          </div>
        )}
        <div className="recu-total">
          <dt>Total</dt>
          <dd>{fcfa(total + frais - remise)}</dd>
        </div>
      </dl>
      {livraison}
      {carte}
    </article>
  );
}
