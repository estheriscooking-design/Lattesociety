"use client";

// Le gobelet d'Esther en vraie 3D (modèle fait dans Blender : blender/gobelet.py → public/3d/gobelet.glb).
// On le tourne au doigt ou à la souris ; lâché, il revient doucement de face.
// Au changement de latté, il fait un tour sur lui-même et le liquide prend la couleur du nouveau latté.
// Tant que le modèle n'est pas prêt (ou si le navigateur n'a pas WebGL), la photo du gobelet reste affichée.
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

type Props = {
  haut: string;
  bas: string;
  sens: number;
  onPret: () => void;
};

const TOUR = Math.PI * 2;

// Dessine le liquide : le fond de couleur `bas` qui monte vers `haut`, avec des coulures comme la sauce sur la photo.
function peindre(ctx: CanvasRenderingContext2D, haut: string, bas: string) {
  const { width: l, height: h } = ctx.canvas;
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, haut);
  g.addColorStop(0.3, haut);
  g.addColorStop(0.72, bas);
  g.addColorStop(1, bas);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, l, h);
  // coulures : des bandes ondulées de la couleur du fond qui remontent le long de la paroi
  ctx.fillStyle = bas;
  const graines = [0.06, 0.19, 0.31, 0.47, 0.58, 0.72, 0.86, 0.95];
  graines.forEach((x0, n) => {
    const largeur = l * (0.025 + ((n * 37) % 5) * 0.008);
    const sommet = h * (0.22 + ((n * 53) % 7) * 0.05);
    ctx.beginPath();
    ctx.moveTo(x0 * l - largeur, h);
    for (let y = h; y >= sommet; y -= 8) {
      const t = (h - y) / (h - sommet);
      ctx.lineTo(x0 * l - largeur * (1 - t * 0.7) + Math.sin(y * 0.05 + n) * 4, y);
    }
    for (let y = sommet; y <= h; y += 8) {
      const t = (h - y) / (h - sommet);
      ctx.lineTo(x0 * l + largeur * (1 - t * 0.7) + Math.sin(y * 0.05 + n + 1.3) * 4, y);
    }
    ctx.closePath();
    ctx.fill();
  });
}

export default function Gobelet3D({ haut, bas, sens, onPret }: Props) {
  const boite = useRef<HTMLDivElement>(null);
  const etat = useRef({
    couleurs: { haut, bas },
    tour: null as null | { debut: number; depart: number; sens: number; peint: boolean },
    repeindre: null as null | ((h: string, b: string) => void),
  });
  const premier = useRef(true);

  // Changement de latté : un tour sur lui-même, la couleur change à mi-tour.
  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    const e = etat.current;
    e.couleurs = { haut, bas };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !e.repeindre) {
      e.repeindre?.(haut, bas);
      return;
    }
    e.tour = { debut: performance.now(), depart: NaN, sens: sens || 1, peint: false };
  }, [haut, bas, sens]);

  useEffect(() => {
    const conteneur = boite.current;
    if (!conteneur) return;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let rendu: THREE.WebGLRenderer;
    try {
      rendu = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "low-power" });
    } catch {
      return; // pas de WebGL : la photo reste
    }
    rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendu.outputColorSpace = THREE.SRGBColorSpace;
    rendu.toneMapping = THREE.NeutralToneMapping;
    rendu.toneMappingExposure = 0.95;
    rendu.setClearColor(0x000000, 0);
    conteneur.appendChild(rendu.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(rendu);
    const piece = new RoomEnvironment();
    scene.environment = pmrem.fromScene(piece, 0.04).texture;
    piece.dispose();

    const lumiere = new THREE.DirectionalLight(0xfff3e0, 0.9);
    lumiere.position.set(-2, 3, 3);
    scene.add(lumiere);

    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
    camera.position.set(0, 0.55, 3.3);
    camera.lookAt(0, -0.02, 0);

    // Le gobelet penche un peu, comme sur la photo d'Esther ; il tourne dans `pivot`.
    const penche = new THREE.Group();
    penche.rotation.z = -0.12;
    scene.add(penche);
    const pivot = new THREE.Group();
    penche.add(pivot);

    // Le liquide est peint dans un petit canevas qu'on repeint au changement de latté.
    const toile = document.createElement("canvas");
    toile.width = 256;
    toile.height = 256;
    const ctx = toile.getContext("2d")!;
    const texture = new THREE.CanvasTexture(toile);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.flipY = false;
    texture.wrapS = THREE.RepeatWrapping;

    const matLiquide = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.7, envMapIntensity: 0.55 });
    const matSurface = new THREE.MeshStandardMaterial({ roughness: 0.45, envMapIntensity: 0.55 });
    const repeindre = (h: string, b: string) => {
      peindre(ctx, h, b);
      texture.needsUpdate = true;
      matSurface.color.set(h).lerp(new THREE.Color("#ffffff"), 0.12);
    };
    etat.current.repeindre = repeindre;
    repeindre(etat.current.couleurs.haut, etat.current.couleurs.bas);

    // Plastique clair : presque invisible, seuls les reflets et le bord le dessinent.
    const matVerre = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      roughness: 0.04,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      transparent: true,
      opacity: 0.14, // slop-ok : matière 3D du plastique, pas du texte
      envMapIntensity: 1.6,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const matGlace = new THREE.MeshPhysicalMaterial({
      color: 0xf4fbff,
      roughness: 0.12,
      clearcoat: 1,
      transparent: true,
      opacity: 0.55, // slop-ok : matière 3D de la glace
      envMapIntensity: 1.4,
    });
    const matPaille = new THREE.MeshStandardMaterial({ color: 0x141212, roughness: 0.32 });
    const autocollant = new THREE.TextureLoader().load("/logo/autocollant-orange.png");
    autocollant.colorSpace = THREE.SRGBColorSpace;
    autocollant.flipY = false;
    autocollant.anisotropy = 4;
    const matAutocollant = new THREE.MeshStandardMaterial({
      map: autocollant,
      roughness: 0.5,
      alphaTest: 0.5,
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const matieres: Record<string, THREE.Material> = {
      gobelet: matVerre,
      liquide: matLiquide,
      fond: matLiquide,
      surface: matSurface,
      glacons: matGlace,
      paille: matPaille,
      autocollant: matAutocollant,
    };

    let vivant = true;
    new GLTFLoader().load("/3d/gobelet.glb", (gltf) => {
      if (!vivant) return;
      gltf.scene.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        const nom = Object.keys(matieres).find((k) => o.name.startsWith(k));
        if (nom) o.material = matieres[nom];
        if (nom === "gobelet") o.renderOrder = 2;
        if (nom === "autocollant") o.renderOrder = 3;
      });
      pivot.add(gltf.scene);
      dessiner();
      conteneur.classList.add("pret");
      onPret();
    });

    // Taille : le canevas suit sa boîte.
    const taille = () => {
      const { width, height } = conteneur.getBoundingClientRect();
      if (!width || !height) return;
      rendu.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
    };
    const observe = new ResizeObserver(taille);
    observe.observe(conteneur);
    taille();

    // Rotation à la main : vitesse, puis retour doux vers la face avant.
    let angle = 0;
    let vitesse = 0;
    let inclinaison = 0;
    let tenu: null | { id: number; x: number; y: number; t: number } = null;
    let lache = 0;
    const appui = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      e.stopPropagation();
      tenu = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
      rendu.domElement.setPointerCapture(e.pointerId);
      conteneur.classList.add("tenu");
      vitesse = 0;
    };
    const glisse = (e: PointerEvent) => {
      if (!tenu || tenu.id !== e.pointerId) return;
      e.stopPropagation();
      const maintenant = performance.now();
      const dx = e.clientX - tenu.x;
      const dy = e.clientY - tenu.y;
      const delta = dx * 0.012;
      angle += delta;
      vitesse = delta / Math.max(8, maintenant - tenu.t) * 16;
      if (e.pointerType === "mouse") inclinaison = Math.max(-0.35, Math.min(0.45, inclinaison + dy * 0.006));
      tenu = { id: e.pointerId, x: e.clientX, y: e.clientY, t: maintenant };
    };
    const relache = (e: PointerEvent) => {
      if (!tenu || tenu.id !== e.pointerId) return;
      e.stopPropagation();
      tenu = null;
      lache = performance.now();
      conteneur.classList.remove("tenu");
    };
    const toile3d = rendu.domElement;
    toile3d.addEventListener("pointerdown", appui);
    toile3d.addEventListener("pointermove", glisse);
    toile3d.addEventListener("pointerup", relache);
    toile3d.addEventListener("pointercancel", relache);

    // Ne dessiner que lorsque le gobelet est à l'écran et l'onglet visible.
    let visible = true;
    const vu = new IntersectionObserver(([x]) => {
      visible = x.isIntersecting;
      if (visible) boucle();
    });
    vu.observe(conteneur);

    const dessiner = () => rendu.render(scene, camera);
    let image = 0;
    let avant = performance.now();
    const facile = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function boucle() {
      cancelAnimationFrame(image);
      if (!vivant || !visible || document.hidden) return;
      image = requestAnimationFrame(boucle);
      const maintenant = performance.now();
      const dt = Math.min(0.05, (maintenant - avant) / 1000);
      avant = maintenant;
      const e = etat.current;

      if (e.tour) {
        // Un tour complet en 0,9 s ; la couleur change quand l'autocollant est derrière.
        if (Number.isNaN(e.tour.depart)) e.tour.depart = Math.round(angle / TOUR) * TOUR;
        const t = Math.min(1, (maintenant - e.tour.debut) / 900);
        angle = e.tour.depart + e.tour.sens * TOUR * facile(t);
        if (t >= 0.5 && !e.tour.peint) {
          repeindre(e.couleurs.haut, e.couleurs.bas);
          e.tour.peint = true;
        }
        if (t >= 1) {
          if (!e.tour.peint) repeindre(e.couleurs.haut, e.couleurs.bas);
          e.tour = null;
          lache = maintenant;
        }
      } else if (!tenu) {
        angle += vitesse;
        vitesse *= Math.pow(0.04, dt);
        // Une fois lâché et presque arrêté, il revient de face et se balance un peu.
        if (Math.abs(vitesse) < 0.002 && maintenant - lache > 900) {
          const face = Math.round(angle / TOUR) * TOUR;
          const balance = calme ? 0 : Math.sin(maintenant / 1600) * 0.32;
          angle += (face + balance - angle) * Math.min(1, dt * 2.2);
          inclinaison += (0 - inclinaison) * Math.min(1, dt * 2);
        }
      }
      pivot.rotation.y = angle;
      penche.rotation.x = inclinaison;
      pivot.position.y = calme ? 0 : Math.sin(maintenant / 1100) * 0.015;
      dessiner();
    }
    const onglet = () => {
      if (!document.hidden) {
        avant = performance.now();
        boucle();
      }
    };
    document.addEventListener("visibilitychange", onglet);
    boucle();

    return () => {
      vivant = false;
      cancelAnimationFrame(image);
      observe.disconnect();
      vu.disconnect();
      document.removeEventListener("visibilitychange", onglet);
      toile3d.removeEventListener("pointerdown", appui);
      toile3d.removeEventListener("pointermove", glisse);
      toile3d.removeEventListener("pointerup", relache);
      toile3d.removeEventListener("pointercancel", relache);
      scene.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      Object.values(matieres).forEach((m) => m.dispose());
      texture.dispose();
      autocollant.dispose();
      pmrem.dispose();
      rendu.dispose();
      toile3d.remove();
    };
    // Le modèle se monte une seule fois ; les couleurs passent par `etat`.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div ref={boite} className="gobelet-3d" aria-hidden="true" />;
}
