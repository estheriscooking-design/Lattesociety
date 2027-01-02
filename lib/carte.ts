// La carte de The Latte Society. Tout ce qui se vend se change ici.
// Les prix sont en FCFA. Un prix `null` veut dire « pas encore fixé par Esther » :
// l'option s'affiche sans montant et n'ajoute rien au total.

// Les trois rayons du site (décision d'Esther, 01/01/2027). Chacun peut être mis « pas disponible » depuis /esther.
export const RAYONS = [
  { id: "latte", nom: "Lattés", un: "Latté glacé", prix: 2000 },
  { id: "frappuccino", nom: "Frappés", un: "Frappé, glace pilée", prix: 2500 },
  { id: "dessert", nom: "Desserts", un: "Dessert", prix: 2000 },
] as const;
export type Rayon = (typeof RAYONS)[number]["id"];

export type Latte = {
  rayon?: Rayon; // absent = latté
  laits?: string[]; // les laits proposés ; absent = entier ou végétal pour un latté, entier pour un frappé
  photo?: string; // photo et ingrédients empruntés à un autre produit, en attendant les siens
  id: string;
  nom: string;
  texte: string; // À FAIRE RELIRE par Esther : descriptions écrites d'après le nom seul.
  prix: number;
  sirop: string | null; // le sirop de la recette, qu'on ne change pas ; null = pas encore précisé
  libre?: boolean; // le latté à composer : le seul où l'on choisit sirops et dessus
  mois?: string; // la saveur du mois : petite étiquette au-dessus du nom
  base?: string; // ce qui fait le goût, dit sous le nom quand le nom seul ne le dit pas
  masque?: boolean; // retiré de la vente, gardé pour le ressortir (et pour lire les anciennes commandes)
  teinte: string; // couleur franche du latté : pastille, couronne, panier
  haut: string; // couleur du haut du gobelet
  bas: string; // couleur du fond du gobelet
  fond: string; // couleur de la page quand ce latté est à l'écran
  // PROPOSITION DU 29/11/2026, À FAIRE VALIDER PAR ESTHER : d'après des recettes courantes.
  cafe: string; // ce qui réveille : café, théine ou rien
  allergenes: string[]; // la crème des recettes contient du lait, même avec le lait d'avoine
};

// Carte du lancement, décidée par Jonathan le 29/11/2026 : six lattés, pour qu'il y ait moins de choix,
// plus une saveur du mois. Sortis : Iced Caramel, Tiramisu, Chocolate Chips.
// « Composez le vôtre » retiré le 29/11, remis le 30/11/2026 à la demande de Jonathan (dernière entrée).
export const LATTES: Latte[] = [
  {
    id: "banana-bread",
    nom: "Banana Bread Latté (BBL)",
    texte: "Café, lait glacé et banane mûre, avec une pointe de cannelle et de vanille, comme un banana bread, sous un nuage de crème.",
    prix: 2000, // décidé par Jonathan le 30/12/2026
    sirop: "Banane",
    teinte: "#C9963F",
    haut: "#F4E3BE",
    bas: "#B9853F",
    fond: "#FCE9A6",
    cafe: "Avec café",
    allergenes: ["lait"],
  },
  {
    id: "cinnamon-roll",
    masque: true,
    nom: "Cinnamon Roll Latté",
    texte: "Café, lait glacé, cannelle et sucre roux, sous un nuage de crème à la cannelle.",
    prix: 4000,
    sirop: "Cannelle",
    teinte: "#A8653A",
    haut: "#F2DCC2",
    bas: "#9C5A33",
    fond: "#F2C9AE",
    cafe: "Avec café",
    allergenes: ["lait"],
  },
  {
    id: "cookies-butter-cloud",
    nom: "Creamy Cloud",
    base: "Base spéculoos",
    texte: "Café, lait et sirop spéculoos, sous un nuage de crème.",
    prix: 2000, // décidé par Jonathan le 30/12/2026
    sirop: "Spéculoos",
    teinte: "#C28E55",
    haut: "#F6E7D0",
    bas: "#C28E55",
    fond: "#F7B08C",
    cafe: "Avec café",
    allergenes: ["lait", "gluten (spéculoos)"],
  },
  {
    id: "matcha",
    masque: true,
    nom: "Matcha Latté",
    texte: "Thé matcha fouetté et sirop vanille, versés sur du lait glacé.",
    prix: 4500,
    sirop: "Vanille",
    teinte: "#7E9A45",
    // Vert mesuré sur les photos d'Esther (#8CA654, #849661, #718C48) : olive, pas menthe.
    haut: "#7E9A45",
    bas: "#DDE2BC",
    fond: "#A9CB62",
    cafe: "Sans café, avec la théine du thé vert",
    allergenes: ["lait"],
  },
  {
    id: "brown-sugar-shaken-espresso",
    nom: "Brown Sugar Shaken Espresso",
    texte:
      "Espresso secoué avec du sucre roux et des glaçons, sirop vanille, allongé au lait, sous un nuage de crème.",
    prix: 2000, // décidé par Jonathan le 30/12/2026
    sirop: "Vanille",
    teinte: "#633A24",
    haut: "#B07C52",
    bas: "#633A24",
    fond: "#C99873",
    cafe: "Avec café (espresso)",
    allergenes: ["lait"],
  },
  {
    id: "ube",
    masque: true,
    nom: "Ube Latté",
    texte: "Ube, l’igname violette, et sirop vanille, sur du lait glacé.",
    prix: 4500,
    sirop: "Vanille",
    teinte: "#8752C2",
    haut: "#8752C2",
    bas: "#ECDDF6",
    fond: "#E4D2F5",
    cafe: "Sans café ni théine",
    allergenes: ["lait"],
  },
  // La saveur du mois : une seule case, qui change chaque mois. Prix proposé, à valider par Esther.
  {
    id: "french-toast",
    masque: true,
    nom: "French Toast Latté",
    mois: "Saveur de décembre",
    texte: "Café, lait glacé, vanille, cannelle et sirop d’érable, comme un pain perdu, sous une crème légère.",
    prix: 4500,
    sirop: "Érable et cannelle",
    teinte: "#B8782E",
    haut: "#F7E6C8",
    bas: "#B8782E",
    fond: "#F9CF9A",
    cafe: "Avec café",
    allergenes: ["lait"],
  },
  // Remis par Jonathan le 30/11/2026, à 4 000 F, sirops et dessus compris (plafonds plus bas).
  {
    id: "compose",
    masque: true,
    nom: "Composez le vôtre",
    texte: "Un latté glacé avec le lait, les sirops et le dessus que vous voulez.",
    prix: 4000,
    sirop: null,
    libre: true,
    teinte: "#FC740D",
    haut: "#F3DFC6",
    bas: "#D49A5E",
    fond: "#FFE2BF",
    cafe: "Avec café",
    allergenes: ["lait", "selon les sirops : gluten (spéculoos), fruits à coque (noisette)"],
  },
];

// Les frappés (« Frappuccino » est une marque déposée), au lait entier seulement. Leurs saveurs sont les leurs,
// pas celles des lattés (Esther, 01/01/2027). Matcha : glace, poudre et sirop de matcha, sans café.
// Les autres saveurs sont à venir. La crème incluse est À CONFIRMER.
LATTES.push({
  ...LATTES.find((x) => x.id === "matcha")!,
  id: "frappe-matcha",
  nom: "Matcha Frappé",
  texte: "Matcha et lait broyés avec de la glace pilée, chantilly et sauce chocolat blanc. Sans café.",
  rayon: "frappuccino",
  photo: "matcha",
  prix: 2500,
  masque: false,
  laits: ["classique", "avoine"], // décidé le 01/01/2027 : le client choisit
  allergenes: [...new Set([...LATTES.find((x) => x.id === "matcha")!.allergenes, "soja possible (chocolat)"])], // sauce chocolat blanc
});

// Liste d'Esther du 01/01/2027 : trois lattés, trois frappés (matcha, pistache, chocolat blanc), des cookies.
// Textes, couleurs et allergènes À FAIRE VALIDER PAR ESTHER ; café des deux frappés non précisé.
const base = LATTES.find((x) => x.id === "matcha")!;
const autre = (l: Partial<Latte> & Pick<Latte, "id" | "nom" | "texte" | "prix" | "teinte" | "haut" | "bas" | "fond" | "cafe" | "allergenes">): Latte => ({
  ...base,
  sirop: null,
  masque: false,
  photo: undefined,
  rayon: "frappuccino",
  ...l,
});
LATTES.push(
  autre({
    id: "frappe-pistache", nom: "Pistache Frappé", sirop: "Pistache", prix: 2500,
    texte: "Pistache et lait entier broyés avec de la glace pilée, chantilly, éclats et sauce pistache.",
    teinte: "#8A9A4B", haut: "#CBD79A", bas: "#9DAD63", fond: "#D8CC9C",
    cafe: "À préciser", allergenes: ["lait", "fruits à coque (pistache)"],
  }),
  autre({
    id: "frappe-chocolat-blanc", nom: "Chocolat Blanc Frappé", sirop: "Chocolat blanc", prix: 2500,
    texte: "Chocolat blanc et lait entier broyés avec de la glace pilée, chantilly et sauce chocolat blanc.",
    teinte: "#B08A52", haut: "#FBF1DC", bas: "#E8D2A6", fond: "#F3EADB",
    cafe: "À préciser", allergenes: ["lait", "soja possible (chocolat)"],
  }),
  autre({
    id: "cookie-chocolat", nom: "Cookie au chocolat", prix: 2000, rayon: "dessert", laits: [],
    texte: "Un cookie aux pépites de chocolat.",
    teinte: "#6B3F22", haut: "#D9A866", bas: "#B87E40", fond: "#B9C6DE",
    cafe: "Sans café", allergenes: ["gluten", "œufs", "lait", "soja possible (chocolat)"],
  }),
  // Les desserts tournent d'une semaine à l'autre : Esther ouvre ou ferme chacun depuis /esther.
  // PRIX DU CHEESECAKE À CONFIRMER (2 000 F repris du cookie).
  autre({
    id: "cheesecake", nom: "Cheesecake spéculoos", prix: 2000, rayon: "dessert", laits: [],
    texte: "Une part de cheesecake, nappée de spéculoos.",
    teinte: "#A8692C", haut: "#F8E7B8", bas: "#C98B45", fond: "#F0A35E",
    cafe: "Sans café", allergenes: ["gluten", "œufs", "lait", "soja possible (spéculoos)"],
  }),
);

export const rayonDe = (l: Latte): Rayon => l.rayon ?? "latte";
export const laitsDe = (l: Latte): Option[] => {
  const ids = l.laits ?? (rayonDe(l) === "latte" ? ["classique", "vegetal"] : ["classique"]);
  return LAITS.filter((o) => ids.includes(o.id));
};
export const photoDe = (l: Latte) => l.photo ?? l.id;

// La carte en vente. LATTES garde tout, pour retrouver le nom et le prix d'une ancienne commande.
// Depuis le 30/12/2026 : Banana Bread, Creamy Cloud et Brown Sugar (décision de Jonathan).
export const CARTE = LATTES.filter((l) => !l.masque);

export const MOUSSES: Option[] = [
  { id: "avec", nom: "Avec cold foam (un peu de lait)", prix: 0 },
  { id: "sans", nom: "Sans cold foam", prix: 0 },
];

export type Option = { id: string; nom: string; prix: number | null };

export const LAITS: Option[] = [
  { id: "classique", nom: "Lait entier", prix: 0 },
  // Esther, 01/01/2027 : pour les lattés, lait entier ou végétal, au même prix. L'avoine est réservée aux matchas.
  // À VÉRIFIER avant mise en ligne : quel lait végétal exactement (Peak et Bonnet Rouge sont des laits de vache).
  { id: "vegetal", nom: "Lait végétal", prix: 0 },
  // Pour le matcha. PRIX À FIXER par Jonathan : 0 en attendant (l'avoine coûte environ 640 F de plus par gobelet).
  { id: "avoine", nom: "Lait d’avoine", prix: 0 },
];

// Le sucre ne change pas le prix. « Normal » n'est pas écrit dans la commande.
export const SUCRES: Option[] = [
  { id: "normal", nom: "Sucre normal", prix: 0 },
  { id: "moins", nom: "Moins sucré", prix: 0 },
];

// Latté à composer : les options sont comprises dans son prix (décision du 11/2026).
// Plafonds proposés par Claude pour que le prix reste tenable, à valider par Esther.
export const MAX_SIROPS = 2;
export const MAX_DESSUS = 1;

// Les sirops ne se choisissent que pour le latté à composer.
export const SIROPS: Option[] = [
  { id: "vanille", nom: "Vanille", prix: 0 },
  { id: "speculoos", nom: "Spéculoos", prix: 0 },
  { id: "coco", nom: "Coco", prix: 0 },
  { id: "caramel", nom: "Caramel", prix: 0 },
  { id: "noisette", nom: "Noisette", prix: 0 },
  { id: "cannelle", nom: "Cannelle", prix: 0 },
  { id: "creme-brulee", nom: "Crème brûlée", prix: 0 },
  { id: "chocolat-blanc", nom: "Chocolat blanc", prix: 0 },
  { id: "pepites-chocolat", nom: "Pépites de chocolat", prix: 0 },
];

export const SUPPLEMENTS: Option[] = [
  { id: "sweet-cream", nom: "Sweet cream", prix: 0 },
  { id: "chantilly", nom: "Crème chantilly", prix: 0 },
  { id: "cold-foam", nom: "Cold foam", prix: 0 },
];

// Livraison, payée par le client. Tarifs des livreurs au départ d'Akpakpa (11/2026) :
// 500 F tout près, 1 000 F plus loin, 1 500 à 2 000 F très loin.
// LE CLASSEMENT DES QUARTIERS EST UNE PROPOSITION de Claude, d'après la distance : à corriger par Esther.
export type Quartier = {
  nom: string;
  ville: "Cotonou" | "Abomey-Calavi";
  frais: number;
};

const cotonou = (frais: number, noms: string[]): Quartier[] =>
  noms.map((nom) => ({ nom, ville: "Cotonou", frais }));

export const QUARTIERS: Quartier[] = [
  ...cotonou(500, [
    "Akpakpa centre",
    "Abokicodji",
    "Agbato",
    "Avotrou",
    "Ayélawadjè",
    "Dandji",
    "Kpondéhou",
    "Midombo",
    "Missessin",
    "PK3",
    "Sènadé",
    "Sodjèatinmè",
    "Suru-Léré",
    "Tanto",
    "Yénawa",
    "Ahouansori",
    "Donatin",
    "Enagnon",
    "Finagnon",
    "Minontchou",
    "Sègbèya",
    "Tokplégbé",
  ]),
  ...cotonou(1000, [
    "Cadjèhoun",
    "Dantokpa",
    "Ganhi",
    "Gbégamey",
    "Haie Vive",
    "Jonquet",
    "Les Cocotiers",
    "Missèbo",
    "Patte d’Oie",
    "Saint-Michel",
    "Sainte-Rita",
    "Sikècodji",
    "Wologuèdè",
    "Zongo",
    "Aïdjèdo",
    "Gbèdjromèdé",
    "Guinkomey",
    "Hindé",
    "Maro-Militaire",
    "Xwlacodji",
  ]),
  ...cotonou(1500, [
    "Agla",
    "Aïbatin",
    "Fidjrossè",
    "Houéyiho",
    "Kouhounou",
    "Mènontin",
    "Vèdoko",
    "Vodjè",
    "Zogbo",
    "Agontikon",
    "Akogbato",
    "Fiyégnon",
    "Gbodjètin",
    "Kindonou",
    "Sètovi",
    "Autre quartier de Cotonou",
  ]),
  ...[
    "Akassato",
    "Calavi centre",
    "Cocotomey",
    "Godomey",
    "Tankpè",
    "Togoudo",
    "Womey",
    "Zogbadjè",
    "Agori",
    "Aïtchédji",
    "Arconville",
    "Atrokpocodji",
    "Bidossessi",
    "Cococodji",
    "Hêvié",
    "Kpota",
    "Ouèdo",
    "Tokan",
    "Zopah",
    "Autre quartier de Calavi",
  ].map((nom): Quartier => ({ nom, ville: "Abomey-Calavi", frais: 2000 })),
];

export const LIVRAISON = {
  mini: Math.min(...QUARTIERS.map((q) => q.frais)),
  maxi: Math.max(...QUARTIERS.map((q) => q.frais)),
};

// Horaires d'Esther (11/2026) : lundi 10 h à 19 h, mardi au samedi 15 h 30 à 19 h 30, fermé le dimanche.
// Indice 0 = dimanche. 30 minutes de délai entre la commande et la livraison.
export const HORAIRES: ({ ouverture: string; fermeture: string } | null)[] = [
  null,
  { ouverture: "10:00", fermeture: "19:00" },
  { ouverture: "15:30", fermeture: "19:30" },
  { ouverture: "15:30", fermeture: "19:30" },
  { ouverture: "15:30", fermeture: "19:30" },
  { ouverture: "15:30", fermeture: "19:30" },
  { ouverture: "15:30", fermeture: "19:30" },
];
export const DELAI = 30;
export const HORAIRES_TEXTE =
  "le lundi de 10 h à 19 h, du mardi au samedi de 15 h 30 à 19 h 30";
export const CONTENANCE = "400 ml";
// Vrai pour les trois lattés en vente (Jonathan, 30/12/2026)
export const CREME = "crème incluse";

const enMinutes = (h: string) => {
  const [a, b] = h.split(":").map(Number);
  return a * 60 + b;
};
const enClair = (h: string) => h.replace(":00", " h").replace(":", " h ");

export const horairesDu = (jour: string) =>
  jour ? HORAIRES[new Date(`${jour}T12:00`).getDay()] : null;

// L'heure qu'il est à Cotonou, où que se trouve le téléphone du client
export function maintenantCotonou() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Porto-Novo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const v = (t: string) => parts.find((x) => x.type === t)!.value;
  return {
    date: `${v("year")}-${v("month")}-${v("day")}`,
    minutes: Number(v("hour")) * 60 + Number(v("minute")),
  };
}

// Peut-on commander « dès que possible » ? Oui si Esther est ouverte et qu'il reste le temps de livrer.
export function ouvertMaintenant() {
  const m = maintenantCotonou();
  const h = horairesDu(m.date);
  return (
    !!h &&
    m.minutes >= enMinutes(h.ouverture) &&
    m.minutes + DELAI <= enMinutes(h.fermeture)
  );
}

export function erreurCreneau(jour: string, heure: string): string | null {
  if (!jour || !heure) return null;
  const h = horairesDu(jour);
  if (!h)
    return "Esther ne livre pas le dimanche. Choisissez un jour du lundi au samedi.";
  const t = enMinutes(heure);
  if (t < enMinutes(h.ouverture) || t > enMinutes(h.fermeture))
    return `Ce jour-là, les livraisons se font de ${enClair(h.ouverture)} à ${enClair(h.fermeture)}.`;
  const m = maintenantCotonou();
  if (jour < m.date) return "Ce jour est déjà passé.";
  if (jour === m.date && t < m.minutes + DELAI)
    return `Il faut au moins ${DELAI} minutes pour préparer et livrer. Choisissez une heure plus tard.`;
  return null;
}

// ---------- Les tournées de livraison
// Au lieu d'une course par commande, les commandes d'une même zone partent ensemble à heure fixe.
// Une zone = un tarif de livraison. Plus la zone est proche d'Akpakpa, plus elle a de tournées.
// HEURES, CAPACITÉ ET DÉLAIS SONT UNE PROPOSITION de Claude (11/2026), à régler par Esther.
export const ZONES: Record<number, string> = {
  500: "Akpakpa et environs",
  1000: "Centre de Cotonou",
  1500: "Ouest de Cotonou",
  2000: "Abomey-Calavi",
};
// Heure d'arrivée prévue chez le client, par zone
const TOURNEES_LUNDI: Record<number, string[]> = {
  500: ["11:00", "12:30", "14:00", "15:30", "17:00", "18:30"],
  1000: ["11:30", "13:30", "15:30", "17:30"],
  1500: ["12:00", "15:00", "18:00"],
  2000: ["12:00", "15:00", "18:00"],
};
const TOURNEES_SEMAINE: Record<number, string[]> = {
  500: ["16:15", "17:15", "18:15", "19:15"],
  1000: ["16:30", "18:00", "19:15"],
  1500: ["17:00", "18:45"],
  2000: ["17:00", "18:45"],
};
// Minutes entre la dernière commande acceptée et l'arrivée : préparation + trajet
export const AVANCE: Record<number, number> = { 500: 45, 1000: 45, 1500: 60, 2000: 60 };
// Gobelets qu'un livreur emporte en une tournée. Les commandes de groupe ont leur propre course.
export const CAPACITE = 12;
// Commandes de groupe : au moins dix gobelets, passées la veille avant 18 h 30 (Jonathan, 29/11/2026)
export const MINI_GROUPE = 10;
export const LIMITE_GROUPE = "18:30";

// Personnalisation des gobelets pour les commandes de groupe.
// SUPPLÉMENT ET DÉLAI DE L'AUTOCOLLANT SONT PROVISOIRES (11/2026) : à fixer après le devis de l'imprimeur.
export const PERSONNALISATIONS = [
  { id: "aucune", nom: "Sans personnalisation", texte: "Le sceau d’Esther seul.", prix: 0, delai: 1 },
  { id: "prenoms", nom: "Un prénom par gobelet", texte: "Esther écrit le prénom de chaque invité.", prix: 0, delai: 1 },
  {
    id: "autocollant",
    nom: "Un autocollant à votre nom",
    texte: "Votre logo ou le nom de la fête, collé à côté du sceau d’Esther.",
    prix: 200, // par gobelet
    delai: 4, // jours entre la commande et la livraison, le temps d'imprimer
  },
] as const;
export type Personnalisation = (typeof PERSONNALISATIONS)[number]["id"];

const dansJours = (n: number) => {
  const d = new Date(`${maintenantCotonou().date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

// Premier jour possible pour un groupe : passé 18 h 30, la veille est close et on recule d'un jour
export function premierJourGroupe(delai = 1): string {
  return dansJours(maintenantCotonou().minutes >= enMinutes(LIMITE_GROUPE) ? delai + 1 : delai);
}

export function tourneesDu(jour: string, frais: number): string[] {
  if (!jour) return [];
  const j = new Date(`${jour}T12:00`).getDay();
  if (j === 0) return [];
  return (j === 1 ? TOURNEES_LUNDI : TOURNEES_SEMAINE)[frais] ?? [];
}

// Les sept prochains jours où Esther livre, aujourd'hui compris
export function joursOuverts(n = 7, delai = 0): string[] {
  const jours: string[] = [];
  const d = new Date(`${dansJours(delai)}T12:00:00Z`);
  while (jours.length < n) {
    if (d.getUTCDay() !== 0) jours.push(d.toISOString().slice(0, 10));
    d.setUTCDate(d.getUTCDate() + 1);
  }
  return jours;
}

// La tournée existe-t-elle, et est-il encore temps de s'y inscrire ?
export function erreurTournee(jour: string, heure: string, frais: number, groupe = false, delai = 1): string | null {
  if (!tourneesDu(jour, frais).includes(heure)) return "Choisissez une tournée de livraison.";
  const m = maintenantCotonou();
  if (jour < m.date) return "Ce jour est déjà passé.";
  if (groupe)
    return jour >= premierJourGroupe(delai)
      ? null
      : delai > 1
        ? `Avec un autocollant à imprimer, la livraison se fait au plus tôt dans ${delai} jours.`
        : `Une commande de groupe se passe la veille avant ${heureEnClair(LIMITE_GROUPE)}.`;
  if (jour === m.date && enMinutes(heure) - (AVANCE[frais] ?? 60) < m.minutes)
    return "Cette tournée est déjà en préparation. Choisissez la suivante.";
  return null;
}

export const heureEnClair = (h: string) => h.replace(":00", " h").replace(":", " h ");
export const jourEnClair = (jour: string) => {
  const m = maintenantCotonou().date;
  const texte = new Date(`${jour}T12:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
  return jour === m ? `Aujourd’hui, ${texte}` : texte.charAt(0).toUpperCase() + texte.slice(1);
};

export type Ligne = {
  cle: string;
  latte: string;
  lait: string;
  sirops: string[];
  supplements: string[];
  quantite: number;
  sucre?: "moins";
  mousse?: "sans"; // seulement avec le lait végétal ou d’avoine : la cold foam est faite à la crème, donc au lait
};

export const cleLigne = (l: Omit<Ligne, "cle" | "quantite">) =>
  [
    l.latte,
    l.lait,
    [...l.sirops].sort().join("+"),
    [...l.supplements].sort().join("+"),
    ...(l.sucre ? [l.sucre] : []),
    ...(l.mousse ? ["sans-mousse"] : []),
  ].join("|");

const trouve = (liste: Option[], id: string | null) =>
  liste.find((o) => o.id === id);

export function prixLigne(l: Ligne): number {
  const latte = LATTES.find((x) => x.id === l.latte);
  if (!latte) return 0;
  const extras =
    (trouve(LAITS, l.lait)?.prix ?? 0) +
    l.sirops.reduce((s, id) => s + (trouve(SIROPS, id)?.prix ?? 0), 0) +
    l.supplements.reduce(
      (s, id) => s + (trouve(SUPPLEMENTS, id)?.prix ?? 0),
      0,
    );
  return (latte.prix + extras) * l.quantite;
}

export function detailLigne(l: Ligne, avecLait = true): string {
  const cookie = LATTES.find((x) => x.id === l.latte)?.rayon === "dessert";
  const parts = avecLait && !cookie ? [trouve(LAITS, l.lait)?.nom] : [];
  for (const id of l.sirops) {
    const sirop = trouve(SIROPS, id);
    if (sirop) parts.push(`sirop ${sirop.nom.toLowerCase()}`);
  }
  for (const id of l.supplements) parts.push(trouve(SUPPLEMENTS, id)?.nom);
  if (l.lait !== "classique" && !LATTES.find((x) => x.id === l.latte)?.libre) parts.push(l.mousse ? "sans cold foam" : "avec cold foam");
  if (l.sucre === "moins") parts.push("moins sucré");
  return parts.filter(Boolean).join(", ");
}

export const fcfa = (n: number) =>
  `${new Intl.NumberFormat("fr-FR").format(n)} F`;

// Numéro WhatsApp d'Esther, au format international sans + (ex. "22901xxxxxxxx").
// null tant qu'Esther ne l'a pas donné : le bouton « Écrire sur WhatsApp » reste caché.
export const WHATSAPP: string | null = null;

// En cas de problème. PROPOSITION DE CLAUDE DU 29/11/2026, À FAIRE VALIDER PAR ESTHER avant la mise en ligne.
export const PROBLEMES: { titre: string; texte: string }[] = [
  {
    titre: "Un retard",
    texte:
      "Si la livraison a plus de 30 minutes de retard sur l’heure choisie, Esther vous prévient. Au-delà d’une heure, la livraison vous est remboursée.",
  },
  {
    titre: "Personne pour recevoir",
    texte:
      "Le livreur vous appelle et attend 10 minutes. Sans réponse, il repart avec le latté. Une nouvelle livraison le même jour reste possible, à vos frais.",
  },
  {
    titre: "Une annulation",
    texte:
      "Gratuite tant qu’Esther n’a pas commencé la préparation, et remboursée en entier par Mobile Money. Pour un groupe, jusqu’à la veille 18 h 30.",
  },
  {
    titre: "Un gobelet renversé",
    texte:
      "Envoyez une photo dans l’heure qui suit la livraison. Esther refait le latté et vous le relivre, ou vous rembourse.",
  },
];
