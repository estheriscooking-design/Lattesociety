// Les ingrédients de chaque latté, posés autour du gobelet dans la boutique, le suivi et le reçu.
// Les ingrédients qui flottent autour du gobelet : position (x, y) et largeur (l) en % de la scène, rotation en degrés.
export type Flottant = { nom: string; x: number; y: number; l: number; r: number };
export const INGREDIENTS: Record<string, Flottant[]> = {
  "banana-bread": [
    { nom: "banane", x: 4, y: 14, l: 30, r: -16 },
    { nom: "cannelle", x: 72, y: 6, l: 22, r: 24 },
    { nom: "cafe", x: 74, y: 64, l: 18, r: -8 },
    { nom: "glacon", x: 8, y: 70, l: 16, r: 12 },
  ],
  "cinnamon-roll": [
    { nom: "cannelle", x: 6, y: 10, l: 24, r: -28 },
    { nom: "sucre-roux", x: 72, y: 14, l: 22, r: 10 },
    { nom: "creme", x: 70, y: 64, l: 22, r: -6 },
    { nom: "cafe", x: 8, y: 68, l: 17, r: 14 },
  ],
  "cookies-butter-cloud": [
    { nom: "speculoos", x: 4, y: 16, l: 28, r: -14 },
    { nom: "creme", x: 72, y: 10, l: 22, r: 8 },
    { nom: "cafe", x: 74, y: 66, l: 17, r: -12 },
    { nom: "speculoos", x: 8, y: 68, l: 20, r: 22 },
  ],
  matcha: [
    { nom: "matcha", x: 4, y: 18, l: 28, r: -10 },
    { nom: "vanille", x: 70, y: 12, l: 26, r: 30 },
    { nom: "glacon", x: 74, y: 66, l: 16, r: -14 },
    { nom: "glacon", x: 10, y: 70, l: 14, r: 18 },
  ],
  "brown-sugar-shaken-espresso": [
    { nom: "sucre-roux", x: 4, y: 16, l: 26, r: -12 },
    { nom: "cafe", x: 74, y: 10, l: 18, r: 16 },
    { nom: "glacon", x: 72, y: 64, l: 17, r: -10 },
    { nom: "cafe", x: 10, y: 68, l: 15, r: -22 },
  ],
  ube: [
    { nom: "ube", x: 4, y: 16, l: 28, r: -12 },
    { nom: "vanille", x: 70, y: 10, l: 26, r: 28 },
    { nom: "glacon", x: 74, y: 66, l: 16, r: -16 },
    { nom: "ube", x: 8, y: 70, l: 18, r: 20 },
  ],
  "french-toast": [
    { nom: "pain-perdu", x: 2, y: 14, l: 30, r: -12 },
    { nom: "erable", x: 72, y: 8, l: 22, r: 14 },
    { nom: "cannelle", x: 72, y: 64, l: 20, r: -30 },
  ],
  "frappe-pistache": [
    { nom: "pistache", x: 70, y: 10, l: 28, r: 12 },
    { nom: "pistache", x: 2, y: 60, l: 22, r: -24 },
    { nom: "creme", x: 2, y: 18, l: 20, r: -8 },
    { nom: "glacon", x: 74, y: 66, l: 16, r: 18 },
  ],
  "frappe-chocolat-blanc": [
    { nom: "chocolat-blanc", x: 2, y: 16, l: 28, r: -14 },
    { nom: "chocolat-blanc", x: 74, y: 8, l: 20, r: 18 },
    { nom: "glacon", x: 74, y: 66, l: 16, r: -14 },
  ],
  "cookie-chocolat": [
    { nom: "chocolat", x: 2, y: 16, l: 26, r: -14 },
    { nom: "sucre-roux", x: 74, y: 12, l: 20, r: 16 },
    { nom: "chocolat", x: 74, y: 66, l: 18, r: 20 },
  ],
  cheesecake: [
    { nom: "speculoos", x: 2, y: 16, l: 28, r: -14 },
    { nom: "creme", x: 74, y: 12, l: 20, r: 10 },
    { nom: "vanille", x: 72, y: 66, l: 24, r: -20 },
  ],
  compose: [
    { nom: "cafe", x: 6, y: 12, l: 18, r: -14 },
    { nom: "vanille", x: 70, y: 10, l: 26, r: 26 },
    { nom: "caramel", x: 76, y: 56, l: 14, r: -8 },
    { nom: "speculoos", x: 6, y: 66, l: 22, r: 16 },
  ],
};
