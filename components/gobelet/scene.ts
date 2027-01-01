// Le gobelet en 3D d'Esther : plastique transparent, couvercle plat cranté, paille kraft, buée et autocollant.
// Les couleurs de chaque boisson sont cuites par Blender (public/gobelet), la forme est celle de l'essai du 01/01/2027. On le fait tourner au doigt, le couvercle saute, il pivote quand on change de latté.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RECETTES, hasard, textureAutocollant, textureBoisson, textureDos, textureMousse, type Recette } from "./textures";

export type Etat = { latte: string; sens: number; mousse: boolean; avoine: boolean; ouvert: boolean };

const BAS = -1.575;
const HAUT = 1.575;
const R_BAS = 0.74;
const R_HAUT = 1.08;
const NIVEAU = 1.09; // le haut de la boisson
const MOUSSE = 0.23; // l’épaisseur de la cold foam, sous le couvercle plat
const rayon = (y: number) => R_BAS + ((y - BAS) / (HAUT - BAS)) * (R_HAUT - R_BAS);

// Le plastique : transparent de face, brillant sur les bords, les reflets viennent de la pièce.
const plastique = (opacite: number, cote: THREE.Side = THREE.FrontSide) => {
  const m = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.04, transparent: true, depthWrite: false, side: cote, envMapIntensity: 0.9 });
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      "#include <opaque_fragment>",
      `float bord = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 2.6);
       float eclat = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
       gl_FragColor = vec4(mix(outgoingLight, vec3(1.0), bord * 0.2), clamp(${opacite.toFixed(3)} + bord * 0.62 + pow(eclat, 4.0) * 0.08, 0.0, 0.92));`,
    );
  };
  m.customProgramCacheKey = () => `plastique-${opacite}`;
  return m;
};

// Ressort : ce qui fait « vivant » quand une pièce arrive à sa place.
function ressort(v: { x: number; v: number }, cible: number, dt: number, raideur = 170, frein = 14) {
  v.v += ((cible - v.x) * raideur - v.v * frein) * dt;
  v.x += v.v * dt;
  return v.x;
}

export async function creerScene(canvas: HTMLCanvasElement, contenance: string, depart: Etat, calme: boolean) {
  const rendu = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  rendu.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(21.5, 1, 0.1, 60);
  camera.position.set(0, 1.5, 14.2);
  camera.lookAt(0, 0.5, 0);

  const pmrem = new THREE.PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const soleil = new THREE.DirectionalLight("#fff2dc", 1.1);
  soleil.position.set(-4, 6, 5);
  scene.add(soleil);

  const penche = new THREE.Group(); // l'inclinaison
  const tourne = new THREE.Group(); // la rotation au doigt
  penche.add(tourne);
  scene.add(penche);

  const paroiFine = plastique(0.025);
  const bordure = plastique(0.24, THREE.DoubleSide);
  const verre = plastique(0.09, THREE.DoubleSide); // le couvercle

  // ---------- La coque
  const tour = (profil: [number, number][], mat: THREE.Material, ordre: number) => {
    const m = new THREE.Mesh(new THREE.LatheGeometry(profil.map(([r, y]) => new THREE.Vector2(r, y)), 96), mat);
    m.renderOrder = ordre;
    return m;
  };
  const coque = tour([[0.001, BAS + 0.02], [R_BAS - 0.08, BAS + 0.02], [R_BAS, BAS + 0.09], [R_HAUT, HAUT]], paroiFine, 3);
  tourne.add(coque);

  const anneau = (r: number, y: number, e: number) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, e, 12, 128).rotateX(Math.PI / 2), bordure);
    m.position.y = y;
    m.renderOrder = 4;
    return m;
  };
  tourne.add(
    anneau(R_BAS - 0.015, BAS + 0.07, 0.03),
    anneau(rayon(BAS + 0.22) + 0.004, BAS + 0.22, 0.012),
    anneau(rayon(HAUT - 0.15) + 0.004, HAUT - 0.15, 0.016),
    anneau(R_HAUT + 0.045, HAUT + 0.01, 0.048),
  );

  // ---------- La boisson
  const textures = new Map<string, THREE.Texture>();
  const charger = (cle: string, faire: () => THREE.Texture) => {
    if (!textures.has(cle)) textures.set(cle, faire());
    return textures.get(cle)!;
  };
  const peau = new THREE.MeshPhysicalMaterial({ roughness: 0.28, clearcoat: 0.4, emissive: "#ffffff", emissiveIntensity: 0.18 });
  const paroi = new THREE.Mesh(new THREE.CylinderGeometry(rayon(NIVEAU) - 0.035, R_BAS - 0.02, NIVEAU - BAS - 0.09, 96, 40, true), peau);
  paroi.position.y = (NIVEAU + BAS + 0.09) / 2;
  const socle = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const fond = new THREE.Mesh(new THREE.CircleGeometry(R_BAS - 0.02, 64), socle);
  fond.rotation.x = Math.PI / 2;
  fond.position.y = BAS + 0.09;
  const surfaceMat = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(rayon(NIVEAU) - 0.036, 96), surfaceMat);
  surface.rotation.x = -Math.PI / 2;
  surface.position.y = NIVEAU;
  tourne.add(paroi, fond, surface);

  // ---------- La cold foam : un coussin irrégulier, plus un dessus propre à chaque latté
  const moussePropre = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  const mousse = new THREE.Group();
  mousse.position.y = NIVEAU;
  const couche = new THREE.Mesh(new THREE.CylinderGeometry(rayon(NIVEAU + MOUSSE) - 0.012, rayon(NIVEAU) - 0.004, MOUSSE, 96, 1, true), moussePropre);
  couche.position.y = MOUSSE / 2;
  const boule = new THREE.SphereGeometry(rayon(NIVEAU + MOUSSE) - 0.012, 96, 40, 0, Math.PI * 2, 0, Math.PI / 2);
  const p = boule.attributes.position;
  const hauteur = (x: number, z: number) => Math.sin(x * 5.1 + z * 2.3) * 0.5 + Math.sin(z * 6.7 - x * 1.9) * 0.35 + Math.sin((x + z) * 11) * 0.15;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const libre = Math.min(1, y / 0.45); // le bord reste collé au gobelet
    p.setY(i, y * 0.12 + hauteur(x, z) * 0.06 * libre);
  }
  boule.computeVertexNormals();
  // Le dessus marbré de Blender, posé à plat sur le coussin
  const R_MOUSSE = rayon(NIVEAU + MOUSSE) - 0.012;
  const uv = boule.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, 0.5 + p.getX(i) / (2 * R_MOUSSE), 0.5 - p.getZ(i) / (2 * R_MOUSSE));
  const marbre = new THREE.MeshStandardMaterial({ roughness: 0.45 });
  const coussin = new THREE.Mesh(boule, marbre);
  coussin.position.y = MOUSSE;
  mousse.add(couche, coussin);
  const sommet = (x: number, z: number) => {
    const R = rayon(NIVEAU + MOUSSE) - 0.012;
    const y = Math.sqrt(Math.max(0, R * R - x * x - z * z));
    return MOUSSE + y * 0.12 + hauteur(x, z) * 0.06 * Math.min(1, y / 0.45);
  };

  const alea = hasard(41);
  const point = (dedans = 0.82): [number, number] => {
    const a = alea() * Math.PI * 2;
    const d = Math.sqrt(alea()) * dedans;
    return [Math.cos(a) * d, Math.sin(a) * d];
  };
  const semis = (n: number, geo: THREE.BufferGeometry, couleur: string) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: couleur, roughness: 0.7 }), n);
    const o = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const [x, z] = point();
      o.position.set(x, sommet(x, z) + 0.008, z);
      o.rotation.set(alea() * 3, alea() * 3, alea() * 3);
      o.scale.setScalar(0.45 + alea() * 0.9);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    return m;
  };
  const spirale = new THREE.CatmullRomCurve3(
    Array.from({ length: 70 }, (_, i) => {
      const t = i / 69;
      const x = Math.cos(t * 13) * (0.08 + t * 0.8);
      const z = Math.sin(t * 13) * (0.08 + t * 0.8);
      return new THREE.Vector3(x, sommet(x, z) + 0.012, z);
    }),
  );
  const dessus: Record<NonNullable<Recette["dessus"]>, THREE.Object3D> = {
    cannelle: semis(420, new THREE.TetrahedronGeometry(0.022), "#9a5520"),
    speculoos: semis(90, new THREE.DodecahedronGeometry(0.052), "#b8702f"),
    caramel: new THREE.Mesh(
      new THREE.TubeGeometry(spirale, 260, 0.032, 8),
      new THREE.MeshStandardMaterial({ color: "#8c4a14", roughness: 0.18 }),
    ),
  };
  mousse.add(...Object.values(dessus));
  tourne.add(mousse);

  // ---------- Les glaçons : ceux du dessus (sans cold foam) et ceux qui affleurent contre la paroi
  const glace = new THREE.MeshPhysicalMaterial({ color: "#fff1da", roughness: 0.06, transparent: true, opacity: 0.45 });
  const cube = new RoundedBoxGeometry(0.4, 0.38, 0.4, 4, 0.08);
  const glacons = new THREE.Group();
  [[-0.5, 0.02, 0.2], [0.12, 0.04, 0.52], [0.52, 0.0, -0.05], [-0.15, 0.06, -0.42], [0.05, 0.08, 0.02], [-0.58, -0.02, -0.3]].forEach(([x, y, z], i) => {
    const g = new THREE.Mesh(cube, glace);
    g.position.set(x, NIVEAU + y - 0.04, z);
    g.rotation.set(i * 0.7, i * 1.3, i * 0.4);
    g.renderOrder = 2;
    glacons.add(g);
  });
  tourne.add(glacons);
  [[-28, 0.88, 1.1, 0.35], [16, 1.05, 0.98, -0.17], [-2, 0.41, 1.02, 0.6], [38, 0.68, 0.88, -0.5], [-45, 0.18, 0.84, 0.25], [24, -0.09, 0.74, -0.7], [150, 0.73, 0.98, 0.3], [200, 0.33, 0.88, -0.4]].forEach(
    ([az, y, taille, rz]) => {
      const g = new THREE.Mesh(cube, glace);
      const a = THREE.MathUtils.degToRad(az);
      const d = rayon(y) - 0.035 - 0.14 * taille;
      g.position.set(Math.sin(a) * d, y, Math.cos(a) * d);
      g.rotation.set(0, a, rz);
      g.scale.set(taille, taille, taille * 0.75);
      g.renderOrder = 2;
      tourne.add(g);
    },
  );

  // ---------- La buée
  const buee = hasard(7);
  const gouttes = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), plastique(0.07), 1400);
  const o = new THREE.Object3D();
  for (let i = 0; i < gouttes.count; i++) {
    const a = buee() * Math.PI * 2;
    const y = BAS + 0.25 + buee() * (NIVEAU - BAS - 0.3);
    const grosse = buee() < 0.05;
    const t = grosse ? 0.026 + buee() * 0.029 : 0.005 + buee() * 0.011;
    o.position.set(Math.sin(a) * (rayon(y) + 0.003), y, Math.cos(a) * (rayon(y) + 0.003));
    o.rotation.set(0, a, 0);
    o.scale.set(t, t * (grosse ? 1.35 : 1), t * 0.45);
    o.updateMatrix();
    gouttes.setMatrixAt(i, o.matrix);
  }
  gouttes.renderOrder = 4;
  tourne.add(gouttes);

  // ---------- L'autocollant devant, les mentions au dos
  const [sceau, dos] = await Promise.all([textureAutocollant(), textureDos(contenance)]);
  const etiquette = (t: THREE.Texture, y: number, h: number, angle: number, milieu: number) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(rayon(y + h / 2) + 0.05, rayon(y - h / 2) + 0.05, h, 48, 8, true, milieu - angle / 2, angle),
      new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.05, roughness: 0.6, envMapIntensity: 0.3 }),
    );
    m.position.y = y;
    m.renderOrder = 5;
    return m;
  };
  tourne.add(etiquette(sceau, -0.12, 1.36, 1.36 / rayon(-0.12), 0), etiquette(dos, -0.15, 0.8, 1.28 / rayon(-0.15), Math.PI));

  // ---------- La paille kraft
  const bas = new THREE.Vector3(-0.28, BAS + 0.35, -0.12);
  const haut = new THREE.Vector3(0.32, BAS + 4.4, 0.02);
  const axe = haut.clone().sub(bas);
  const paille = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, axe.length(), 32),
    new THREE.MeshStandardMaterial({ color: "#b9854c", roughness: 0.75 }),
  );
  paille.position.copy(bas).add(haut).multiplyScalar(0.5);
  paille.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axe.normalize());
  tourne.add(paille);

  // ---------- Le couvercle plat, cranté, percé pour la paille
  const couvercle = new THREE.Group();
  const dessusPlat = tour(
    [[R_HAUT + 0.04, -0.02], [R_HAUT + 0.025, 0.11], [R_HAUT - 0.02, 0.15], [R_HAUT - 0.09, 0.15], [R_HAUT - 0.13, 0.08], [0.52, 0.09], [0.47, 0.15], [0.3, 0.16], [0.16, 0.16]],
    verre,
    6,
  );
  const crans = new THREE.InstancedMesh(new THREE.SphereGeometry(0.018, 8, 6).scale(0.7, 2.6, 0.7), bordure, 72);
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    o.position.set(Math.cos(a) * (R_HAUT + 0.03), 0.07, Math.sin(a) * (R_HAUT + 0.03));
    o.rotation.set(0, 0, 0);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    crans.setMatrixAt(i, o.matrix);
  }
  crans.renderOrder = 6;
  couvercle.add(dessusPlat, crans, anneau(R_HAUT - 0.045, 0.15, 0.022), anneau(0.5, 0.12, 0.014), anneau(0.16, 0.16, 0.018), anneau(R_HAUT + 0.04, 0, 0.03));
  couvercle.position.y = HAUT + 0.02;
  tourne.add(couvercle);

  // ---------- La vie du gobelet
  let etat = { ...depart };
  let montre = depart.latte;
  let bascule: { t: number; sens: number; fait: boolean } | null = null;
  let angle = -0.12;
  let vitesse = 0;
  let tenu = false;
  let pointeur = { x: 0, y: 0 };
  const leve = { x: depart.ouvert ? 1 : 0, v: 0 };
  const creme = { x: depart.mousse ? 1 : 0, v: 0 };
  const saut = { x: 0, v: 0 };

  const habiller = () => {
    const r = RECETTES[montre] ?? RECETTES["banana-bread"];
    peau.map = peau.emissiveMap = charger(montre, () => textureBoisson(montre, NIVEAU - BAS));
    peau.color.set(etat.avoine ? "#f3e8d2" : "#ffffff");
    peau.needsUpdate = true;
    marbre.map = charger(`${montre}-mousse`, () => textureMousse(montre));
    marbre.needsUpdate = true;
    surfaceMat.color.set(r.haut);
    socle.color.set(r.fond);
    moussePropre.color.set(r.mousse);
    (Object.keys(dessus) as NonNullable<Recette["dessus"]>[]).forEach((k) => (dessus[k].visible = k === r.dessus));
  };
  habiller();

  const taille = () => {
    const l = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!l || !h) return;
    rendu.setSize(l, h, false);
    camera.aspect = l / h;
    camera.updateProjectionMatrix();
  };
  const observateur = new ResizeObserver(() => {
    taille();
    rendu.render(scene, camera);
  });
  observateur.observe(canvas);
  taille();

  let visible = true;
  const vue = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
  vue.observe(canvas);

  let avant = performance.now();
  let temps = 0;
  const image = (maintenant: number) => {
    const dt = Math.min(0.033, (maintenant - avant) / 1000);
    avant = maintenant;
    if (!visible) return;
    temps += dt;

    let tour = 0;
    let bond = 0;
    if (bascule) {
      bascule.t = Math.min(1, bascule.t + dt / 0.85);
      const t = bascule.t;
      const doux = t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
      tour = -bascule.sens * Math.PI * 2 * doux;
      bond = Math.sin(Math.PI * t) * 0.34;
      // La boisson change quand le gobelet montre son dos
      if (!bascule.fait && doux >= 0.5) {
        bascule.fait = true;
        montre = etat.latte;
        habiller();
        saut.v -= 0.9;
      }
      if (t === 1) bascule = null;
    }

    if (!tenu) {
      angle += vitesse * dt;
      vitesse *= Math.exp(-2.6 * dt);
      // Au repos, l'autocollant revient face à soi
      if (Math.abs(vitesse) < 0.7) angle += (Math.round((angle + 0.12) / (Math.PI * 2)) * Math.PI * 2 - 0.12 - angle) * Math.min(1, dt * 1.6);
    }
    const balance = calme ? 0 : Math.sin(temps * 0.9) * 0.09;
    tourne.rotation.y = angle + tour + balance + pointeur.x * 0.22;

    const l = ressort(leve, etat.ouvert ? 1 : 0, dt, 120, 11);
    couvercle.position.set(l * 1.05, HAUT + 0.02 + l * 1.25 + (calme ? 0 : Math.sin(temps * 2.1) * 0.05 * l), l * 0.3);
    couvercle.rotation.z = -l * 0.62;
    couvercle.rotation.x = l * 0.3;

    const c = Math.max(0, ressort(creme, etat.mousse ? 1 : 0, dt, 140, 13));
    mousse.visible = c > 0.02;
    mousse.scale.set(1, c, 1);
    glacons.position.y = -c * 0.06;

    const s = ressort(saut, 0, dt, 190, 9);
    penche.position.y = bond + s + (calme ? 0 : Math.sin(temps * 1.4) * 0.028);
    penche.scale.set(1 - s * 0.35, 1 + s * 0.6, 1 - s * 0.35);
    penche.rotation.z = -0.13 + pointeur.x * -0.035;
    penche.rotation.x = 0.04 + pointeur.y * 0.07;

    rendu.render(scene, camera);
  };
  rendu.setAnimationLoop(image);

  const rayonVise = new THREE.Raycaster();
  const viser = (x: number, y: number, objets: THREE.Object3D[]) => {
    const b = canvas.getBoundingClientRect();
    rayonVise.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, -((y - b.top) / b.height) * 2 + 1), camera);
    return rayonVise.intersectObjects(objets, false).length > 0;
  };

  return {
    changer(nouvel: Etat) {
      const autre = nouvel.latte !== etat.latte;
      const laitChange = nouvel.avoine !== etat.avoine;
      etat = { ...nouvel };
      if (autre && !calme) bascule = { t: 0, sens: nouvel.sens, fait: false };
      else if (autre || laitChange) {
        montre = etat.latte;
        habiller();
        if (!calme) saut.v -= 0.7;
      }
    },
    surLeGobelet: (x: number, y: number) => viser(x, y, [coque, dessusPlat]),
    surLeCouvercle: (x: number, y: number) => viser(x, y, [dessusPlat]),
    saisir() {
      tenu = true;
      vitesse = 0;
    },
    tirer(dx: number, dt: number) {
      const d = (dx / Math.max(1, canvas.clientWidth)) * 7;
      angle += d;
      vitesse = d / Math.max(dt, 0.008);
    },
    lacher() {
      tenu = false;
      vitesse = THREE.MathUtils.clamp(vitesse, -14, 14);
    },
    suivre(x: number, y: number) {
      if (!calme) pointeur = { x, y };
    },
    rebondir() {
      if (!calme) saut.v -= 1.3;
    },
    // Une photo du gobelet tel qu'il est, pour la miniature qui file vers le panier
    photo() {
      rendu.render(scene, camera);
      return canvas.toDataURL("image/png");
    },
    detruire() {
      rendu.setAnimationLoop(null);
      observateur.disconnect();
      vue.disconnect();
      pmrem.dispose();
      rendu.dispose();
    },
  };
}

export type Scene = Awaited<ReturnType<typeof creerScene>>;
