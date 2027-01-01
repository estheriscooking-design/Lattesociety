// Ce qui habille le gobelet en 3D : la boisson (images cuites par Blender, dans public/gobelet), l'autocollant
// d'Esther et le dos (peints sur un canvas, donc nets à toutes les tailles).
import * as THREE from "three";

export type Recette = {
  fond: string; // le café, en bas
  milieu: string;
  haut: string; // le lait, en haut
  mousse: string;
  dessus?: "cannelle" | "speculoos" | "caramel"; // absent = crème nue
  coulures: number; // marbrures le long de la paroi
};

export const RECETTES: Record<string, Recette> = {
  "banana-bread": { fond: "#6e3608", milieu: "#c4842a", haut: "#ecd089", mousse: "#fbeec4", dessus: "cannelle", coulures: 5 },
  "cookies-butter-cloud": { fond: "#8a4f26", milieu: "#d4a46c", haut: "#f3e0c2", mousse: "#fffaf0", dessus: "speculoos", coulures: 3 },
  "brown-sugar-shaken-espresso": { fond: "#261005", milieu: "#7a3a14", haut: "#cf9c66", mousse: "#f3dfbd", dessus: "caramel", coulures: 14 },
  // Broyé avec la glace : un vert presque uni (#7E9A45, mesuré sur les photos d’Esther)
  matcha: { fond: "#6c8636", milieu: "#7e9a45", haut: "#a9bd73", mousse: "#f6f3e0", coulures: 3 },
  "frappe-pistache": { fond: "#87984c", milieu: "#a8b96c", haut: "#d3dea4", mousse: "#f6f3e0", coulures: 4 },
  "frappe-chocolat-blanc": { fond: "#d9bd86", milieu: "#ecdcb6", haut: "#fbf3e0", mousse: "#fffaf0", coulures: 5 },
};

export const BRUN = "#4d2f2f";
const CREME_PAPIER = "#ffeaca";

// Toujours le même hasard : la boisson ne change pas d'aspect d'une visite à l'autre.
export function hasard(graine: number) {
  let a = graine;
  return () => {
    a = (a * 16807) % 2147483647;
    return (a - 1) / 2147483646;
  };
}

const toile = (l: number, h: number) => {
  const c = document.createElement("canvas");
  c.width = l;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
};

const texture = (c: HTMLCanvasElement) => {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};

// Les couleurs de la boisson, cuites par Blender : une image autour, une pour le dessus.
const chargeur = () => new THREE.TextureLoader();
const cuite = (nom: string) => {
  const t = chargeur().load(`/gobelet/${nom}.webp`);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
const avecImage = (id: string) => (RECETTES[id] ? id : "banana-bread");

// `haut` : la hauteur de boisson dans la scène ; l'image commence au fond du gobelet, la paroi un peu au-dessus.
// Une seule couleur par boisson, comme la bouteille de Swoon (demande du 01/01/2027), avec un grain de fruit mixé.
const UNIES: Record<string, string> = {
  "banana-bread": "#cf9a36",
  "cookies-butter-cloud": "#c4834c",
  "brown-sugar-shaken-espresso": "#8c5230",
  matcha: "#8faa48",
  "frappe-pistache": "#a8bc5a",
  "frappe-chocolat-blanc": "#e3bd76",
};

export function textureUnie(id: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const x = c.getContext("2d")!;
  x.fillStyle = UNIES[id] ?? UNIES["banana-bread"];
  x.fillRect(0, 0, 1024, 1024);
  const alea = hasard(17);
  for (let i = 0; i < 2600; i++) {
    x.fillStyle = i % 2 ? "rgba(255,244,220,0.5)" : "rgba(60,30,10,0.28)"; // slop-ok : grain peint dans la texture
    x.beginPath();
    x.arc(alea() * 1024, alea() * 1024, 0.8 + alea() * 2.2, 0, Math.PI * 2);
    x.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

// Le texte en arc : en haut il suit le rond dans le sens des aiguilles, en bas il reste à l'endroit.
function arc(x: CanvasRenderingContext2D, texte: string, centre: number, rayon: number, haut: boolean, espace: number) {
  const larges = [...texte].map((l) => x.measureText(l).width + espace);
  const total = larges.reduce((s, l) => s + l, 0) - espace;
  let angle = haut ? -Math.PI / 2 - total / rayon / 2 : Math.PI / 2 + total / rayon / 2;
  [...texte].forEach((lettre, i) => {
    const demi = (larges[i] - espace) / 2 / rayon;
    angle += haut ? demi : -demi;
    x.save();
    x.translate(centre + Math.cos(angle) * rayon, centre + Math.sin(angle) * rayon);
    x.rotate(angle + (haut ? Math.PI / 2 : -Math.PI / 2));
    x.fillText(lettre, 0, 0);
    x.restore();
    angle += haut ? demi + espace / rayon : -(demi + espace / rayon);
  });
}

export async function textureAutocollant() {
  const T = 1024;
  const [c, x] = toile(T, T);
  const logo = new Image();
  logo.src = "/logo/script-brun.png";
  await Promise.all([logo.decode(), document.fonts.ready]);
  const m = T / 2;
  x.fillStyle = CREME_PAPIER;
  x.beginPath();
  x.arc(m, m, m - 6, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = BRUN;
  x.font = '700 82px "General Sans", system-ui, sans-serif';
  x.textAlign = "center";
  x.textBaseline = "middle";
  arc(x, "THE LATTE SOCIETY", m, m - 98, true, 6);
  arc(x, "THE LATTE SOCIETY", m, m - 98, false, 6);
  for (const cote of [-1, 1]) {
    const px = m + cote * (m - 98);
    x.beginPath();
    x.moveTo(px, m - 34);
    x.quadraticCurveTo(px + 6, m - 6, px + 34, m);
    x.quadraticCurveTo(px + 6, m + 6, px, m + 34);
    x.quadraticCurveTo(px - 6, m + 6, px - 34, m);
    x.quadraticCurveTo(px - 6, m - 6, px, m - 34);
    x.fill();
  }
  const l = T * 0.58;
  const h = (l * logo.naturalHeight) / logo.naturalWidth;
  x.drawImage(logo, m - l / 2, m - h / 2, l, h);
  return texture(c);
}

// Au dos, pour qui fait tourner le gobelet
export async function textureDos(contenance: string) {
  const [c, x] = toile(1024, 640);
  await document.fonts.ready;
  x.fillStyle = BRUN;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = '900 190px "Archivo", "General Sans", sans-serif';
  x.fillText(contenance.toUpperCase(), 512, 190);
  x.font = '700 66px "General Sans", system-ui, sans-serif';
  x.fillText("FAIT MAIN PAR ESTHER", 512, 380);
  x.fillText("À COTONOU", 512, 470);
  return texture(c);
}
