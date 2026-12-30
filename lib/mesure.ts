// Compte, depuis le navigateur, un parfum ajouté ou une zone choisie. Aucune donnée personnelle.
// Une fois par visite et par valeur, pour compter des gens et non des clics.
export function mesurer(quoi: string) {
  try {
    const cle = `latte-society-${quoi}`;
    if (sessionStorage.getItem(cle)) return;
    sessionStorage.setItem(cle, "1");
    fetch("/api/visite", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ quoi, source: sessionStorage.getItem("latte-society-source") ?? "direct" }),
      keepalive: true,
    }).catch(() => {});
  } catch {}
}
