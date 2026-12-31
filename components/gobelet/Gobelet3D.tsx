"use client";

// La toile du gobelet et les gestes : glisser sur le gobelet le fait tourner, glisser à côté change de latté,
// toucher le couvercle le fait sauter. three.js n'est chargé qu'ici, après la page.
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import type { Etat, Scene } from "./scene";

export type Commandes = { photo: () => string | null; rebondir: () => void };

export default function Gobelet3D({
  etat,
  contenance,
  commandes,
  onPret,
  onCouvercle,
  onPas,
}: {
  etat: Etat;
  contenance: string;
  commandes: Ref<Commandes>;
  onPret: (pret: boolean) => void;
  onCouvercle: () => void;
  onPas: (delta: number) => void;
}) {
  const toile = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Scene | null>(null);
  const dernier = useRef(etat);
  const geste = useRef<{ id: number; x: number; y: number; x0: number; t: number; tourne: boolean } | null>(null);

  useEffect(() => {
    let fini = false;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("./scene")
      .then(({ creerScene }) => creerScene(toile.current!, contenance, dernier.current, calme))
      .then((s) => {
        if (fini) return s.detruire();
        scene.current = s;
        s.changer(dernier.current);
        onPret(true);
      })
      // Sans WebGL, la photo du gobelet reste affichée
      .catch((e) => console.warn("Gobelet 3D indisponible", e));
    return () => {
      fini = true;
      scene.current?.detruire();
      scene.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- la scène se construit une seule fois
  }, []);

  useEffect(() => {
    dernier.current = etat;
    scene.current?.changer(etat);
  }, [etat]);

  useImperativeHandle(commandes, () => ({
    photo: () => scene.current?.photo() ?? null,
    rebondir: () => scene.current?.rebondir(),
  }), []);

  const suivre = (e: React.PointerEvent) => {
    const b = e.currentTarget.getBoundingClientRect();
    scene.current?.suivre((e.clientX - b.left) / b.width - 0.5, (e.clientY - b.top) / b.height - 0.5);
  };

  return (
    <canvas
      ref={toile}
      className="toile-gobelet"
      aria-hidden="true"
      onPointerDown={(e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const tourne = scene.current?.surLeGobelet(e.clientX, e.clientY) ?? false;
        geste.current = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, t: e.timeStamp, tourne };
        e.currentTarget.setPointerCapture(e.pointerId);
        if (tourne) scene.current?.saisir();
      }}
      onPointerMove={(e) => {
        const g = geste.current;
        if (e.pointerType === "mouse") {
          suivre(e);
          e.currentTarget.style.cursor = g?.tourne ? "grabbing" : scene.current?.surLeCouvercle(e.clientX, e.clientY) ? "pointer" : "grab";
        }
        if (!g || g.id !== e.pointerId || !g.tourne) return;
        scene.current?.tirer(e.clientX - g.x, (e.timeStamp - g.t) / 1000);
        g.x = e.clientX;
        g.t = e.timeStamp;
      }}
      onPointerUp={(e) => {
        const g = geste.current;
        geste.current = null;
        if (!g || g.id !== e.pointerId) return;
        if (g.tourne) scene.current?.lacher();
        const dx = e.clientX - g.x0;
        if (Math.abs(dx) < 6 && Math.abs(e.clientY - g.y) < 8) {
          if (scene.current?.surLeCouvercle(e.clientX, e.clientY)) onCouvercle();
          else if (g.tourne) scene.current?.rebondir();
        } else if (!g.tourne && Math.abs(dx) > 50) onPas(dx < 0 ? 1 : -1);
      }}
      onPointerCancel={() => {
        geste.current = null;
        scene.current?.lacher();
      }}
      onPointerLeave={() => scene.current?.suivre(0, 0)}
    />
  );
}
