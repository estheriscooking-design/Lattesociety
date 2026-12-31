// Les messages de vérification du navigateur, en français quelle que soit la langue du téléphone.
type Champ = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

// Un numéro : au moins huit chiffres, sans lettres
export const numeroValable = (v: string) => /^[\d\s+().-]+$/.test(v.trim()) && v.replace(/\D/g, "").length >= 8;

export function messageFrancais(e: { target: EventTarget }) {
  const c = e.target as Champ;
  c.setCustomValidity("");
  if (c.type === "tel" && c.value && !numeroValable(c.value)) c.setCustomValidity("Indiquez un numéro valable, par exemple 01 97 00 00 00.");
  else if (c.validity.valueMissing)
    c.setCustomValidity(
      c.tagName === "SELECT" ? "Choisissez dans la liste." : c.type === "radio" ? "Choisissez une option." : "Remplissez ce champ.",
    );
}

// À poser sur le formulaire : vérifie au chargement et à chaque saisie
export const verifierEnFrancais = {
  onInvalidCapture: messageFrancais,
  onInputCapture: messageFrancais,
  onChangeCapture: messageFrancais,
};
