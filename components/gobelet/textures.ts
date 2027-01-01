// Ce qui habille le gobelet en 3D : la boisson, l'autocollant d'Esther et le dos. Tout est peint sur un canvas,
// donc net à toutes les tailles et sans fichier à télécharger.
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

export function textureBoisson(r: Recette, avoine: boolean) {
  const L = 1024;
  const H = 1024;
  const [c, x] = toile(L, H);
  const degrade = x.createLinearGradient(0, H, 0, 0);
  degrade.addColorStop(0, r.fond);
  degrade.addColorStop(0.22, r.fond);
  degrade.addColorStop(0.5, r.milieu);
  degrade.addColorStop(0.82, r.haut);
  degrade.addColorStop(1, r.haut);
  x.fillStyle = degrade;
  x.fillRect(0, 0, L, H);

  const alea = hasard(r.coulures * 977 + 13);
  // Les nuages : le lait et le café qui ne sont pas encore mélangés
  for (let i = 0; i < 150; i++) {
    const cx = alea() * L;
    const cy = H * (0.12 + alea() * 0.72);
    const rayon = 30 + alea() * 90;
    const teinte = cy / H < 0.5 ? r.haut : alea() > 0.45 ? r.haut : r.fond;
    for (const dx of [-L, 0, L]) {
      const g = x.createRadialGradient(cx + dx, cy, 0, cx + dx, cy, rayon);
      g.addColorStop(0, teinte + "66");
      g.addColorStop(1, teinte + "00");
      x.fillStyle = g;
      x.fillRect(cx + dx - rayon, cy - rayon, rayon * 2, rayon * 2);
    }
  }
  // Les coulures de sirop, du haut vers le bas
  x.lineCap = "round";
  for (let i = 0; i < r.coulures; i++) {
    let cx = (i / r.coulures) * L + alea() * 60;
    let cy = -10;
    const bas = H * (0.3 + alea() * 0.45);
    let large = 12 + alea() * 26;
    x.strokeStyle = r.fond + (r.coulures > 8 ? "9a" : "38");
    while (cy < bas) {
      const nx = cx + (alea() - 0.5) * 44;
      const ny = cy + 40 + alea() * 40;
      x.lineWidth = large;
      x.beginPath();
      x.moveTo(cx, cy);
      x.quadraticCurveTo(cx + (alea() - 0.5) * 60, (cy + ny) / 2, nx, ny);
      x.stroke();
      cx = nx;
      cy = ny;
      large *= 0.86;
    }
  }
  // Les glaçons qu'on devine contre la paroi
  for (let i = 0; i < 26; i++) {
    const cote = 70 + alea() * 70;
    x.save();
    x.translate(alea() * L, H * (0.04 + alea() * 0.42));
    x.rotate(alea() * 3);
    const g = x.createLinearGradient(-cote / 2, -cote / 2, cote / 2, cote / 2);
    g.addColorStop(0, "rgba(255,255,255,0.28)");
    g.addColorStop(0.5, "rgba(255,255,255,0.08)");
    g.addColorStop(1, "rgba(255,255,255,0.26)");
    x.fillStyle = g;
    x.strokeStyle = "rgba(255,255,255,0.16)";
    x.lineWidth = 3;
    x.beginPath();
    x.roundRect(-cote / 2, -cote / 2, cote, cote, cote * 0.38);
    x.fill();
    x.stroke();
    x.restore();
  }
  if (avoine) {
    x.fillStyle = "rgba(196,160,110,0.16)";
    x.fillRect(0, 0, L, H);
  }
  const t = texture(c);
  t.wrapS = THREE.RepeatWrapping;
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
