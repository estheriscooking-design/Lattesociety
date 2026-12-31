// La miniature du gobelet part vers le panier en arc, puis le panier rebondit à son arrivée.
export function envoler(source: string) {
  const panier = document.querySelector<HTMLElement>(".bouton-panier");
  const depart = document.querySelector<HTMLElement>(".image-produit");
  if (!panier || !depart || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const de = depart.getBoundingClientRect();
  const vers = panier.getBoundingClientRect();
  const img = document.createElement("img");
  img.src = source;
  img.alt = "";
  img.className = "gobelet-volant";
  const taille = Math.min(220, de.width * 0.5);
  img.style.width = `${taille}px`;
  document.body.append(img);
  const x0 = de.left + de.width / 2;
  // Si le gobelet est sorti de l'écran (téléphone), la miniature part du bas
  const y0 = de.bottom > 120 ? de.top + de.height / 2 : window.innerHeight * 0.7;
  const x1 = vers.left + vers.width * 0.7;
  const y1 = vers.top + vers.height / 2;
  const arc = Math.min(130, window.innerWidth * 0.14);
  const images = Array.from({ length: 36 }, (_, i) => {
    const t = i / 35;
    const u = t * t * (3 - 2 * t);
    const bosse = Math.sin(Math.PI * t);
    const x = x0 + (x1 - x0) * u - arc * bosse;
    const y = y0 + (y1 - y0) * u - Math.min(60, y0 * 0.18) * bosse;
    return {
      transform: `translate(${x}px, ${y}px) translate(-50%, -50%) rotate(${14 - 40 * bosse + u * 18}deg) scale(${1 - u * 0.92 + 0.12 * bosse})`,
      opacity: Math.min(1, t * 8, (1 - t) * 14),
    };
  });
  const vol = img.animate(images, { duration: 680, fill: "forwards" });
  vol.oncancel = () => img.remove();
  vol.onfinish = () => {
    img.remove();
    panier.animate(
      [{ scale: "1" }, { scale: "1.14 0.84" }, { scale: "0.93 1.1" }, { scale: "1.04 0.97" }, { scale: "1" }],
      { duration: 420, easing: "ease-out" },
    );
    panier.querySelector(".nombre-panier")?.animate([{ scale: "1.5" }, { scale: "1" }], { duration: 340 });
  };
}
