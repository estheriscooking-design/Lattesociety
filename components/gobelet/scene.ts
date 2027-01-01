// Le gobelet en 3D, construit par le code : plastique, boisson, cold foam, glaçons, paille, couvercle bombé
// et l'autocollant d'Esther. On le fait tourner au doigt, le couvercle saute, il pivote quand on change de latté.
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { RECETTES, hasard, textureAutocollant, textureBoisson, textureDos, type Recette } from "./textures";

export type Etat = { latte: string; sens: number; mousse: boolean; avoine: boolean; ouvert: boolean };

const BAS = -1.55;
const HAUT = 1.45;
const R_BAS = 0.82;
const R_HAUT = 1.12;
const NIVEAU = 0.98; // le haut de la boisson
const MOUSSE = 0.32; // l’épaisseur de la cold foam
const rayon = (y: number) => R_BAS + ((y - BAS) / (HAUT - BAS)) * (R_HAUT - R_BAS);

// Le plastique : presque invisible de face, brillant sur les bords, avec deux reflets verticaux.
const plastique = () =>
  new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        vN = normalize(normalMatrix * normal); vV = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      varying vec3 vN; varying vec3 vV;
      void main() {
        vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n;
        float bord = pow(1.0 - abs(dot(n, normalize(vV))), 2.4);
        float reflet = smoothstep(0.10, 0.0, abs(n.x + 0.62)) * 0.55 + smoothstep(0.05, 0.0, abs(n.x - 0.74)) * 0.35;
        gl_FragColor = vec4(1.0, 0.99, 0.96, clamp(0.05 + bord * 0.62 + reflet, 0.0, 0.85));
      }`,
    side: THREE.DoubleSide,
  });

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
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60);
  camera.position.set(0, 1.5, 14.2);
  camera.lookAt(0, 0.42, 0);

  const pmrem = new THREE.PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.45;
  scene.add(new THREE.HemisphereLight("#fffaf2", "#8a6248", 1.35));
  const soleil = new THREE.DirectionalLight("#fff4e2", 1.5);
  soleil.position.set(-3, 4, 5);
  scene.add(soleil);

  const penche = new THREE.Group(); // l'inclinaison
  const tourne = new THREE.Group(); // la rotation au doigt
  penche.add(tourne);
  scene.add(penche);

  const verre = plastique();

  // ---------- La coque
  const profil: THREE.Vector2[] = [new THREE.Vector2(0, BAS - 0.04)];
  profil.push(new THREE.Vector2(R_BAS - 0.14, BAS - 0.04));
  profil.push(new THREE.Vector2(R_BAS - 0.02, BAS + 0.03));
  for (let i = 1; i <= 12; i++) {
    const y = BAS + 0.1 + ((HAUT - BAS - 0.1) * i) / 12;
    profil.push(new THREE.Vector2(rayon(y) + 0.03, y));
  }
  const coque = new THREE.Mesh(new THREE.LatheGeometry(profil, 96), verre);
  coque.renderOrder = 3;
  tourne.add(coque);

  const bordure = new THREE.MeshStandardMaterial({ color: "#fffaf0", transparent: true, opacity: 0.62, roughness: 0.15 });
  const anneau = (r: number, y: number, e: number) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, e, 12, 96), bordure);
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    m.renderOrder = 4;
    return m;
  };
  tourne.add(anneau(R_HAUT + 0.045, HAUT, 0.038), anneau(rayon(HAUT - 0.16) + 0.035, HAUT - 0.16, 0.014), anneau(R_BAS - 0.06, BAS - 0.02, 0.018));

  // ---------- La boisson
  const textures = new Map<string, THREE.Texture>();
  const boisson = (id: string, avoine: boolean) => {
    const cle = `${id}|${avoine}`;
    if (!textures.has(cle)) textures.set(cle, textureBoisson(RECETTES[id] ?? RECETTES["banana-bread"], avoine));
    return textures.get(cle)!;
  };
  const peau = new THREE.MeshStandardMaterial({ roughness: 0.45, envMapIntensity: 0.2 });
  const paroi = new THREE.Mesh(new THREE.CylinderGeometry(rayon(NIVEAU), R_BAS, NIVEAU - BAS, 96, 1, true), peau);
  paroi.position.y = (NIVEAU + BAS) / 2;
  const socle = new THREE.MeshStandardMaterial({ roughness: 0.4 });
  const fond = new THREE.Mesh(new THREE.CircleGeometry(R_BAS, 64), socle);
  fond.rotation.x = Math.PI / 2;
  fond.position.y = BAS;
  const surfaceMat = new THREE.MeshStandardMaterial({ roughness: 0.3 });
  const surface = new THREE.Mesh(new THREE.CircleGeometry(rayon(NIVEAU) - 0.005, 96), surfaceMat);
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
    p.setY(i, y * 0.3 + hauteur(x, z) * 0.075 * libre);
  }
  boule.computeVertexNormals();
  const coussin = new THREE.Mesh(boule, moussePropre);
  coussin.position.y = MOUSSE;
  mousse.add(couche, coussin);
  const sommet = (x: number, z: number) => {
    const R = rayon(NIVEAU + MOUSSE) - 0.012;
    const y = Math.sqrt(Math.max(0, R * R - x * x - z * z));
    return MOUSSE + y * 0.3 + hauteur(x, z) * 0.075 * Math.min(1, y / 0.45);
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

  // ---------- Les glaçons, visibles surtout quand on retire la cold foam
  const glace = new THREE.MeshStandardMaterial({ color: "#fff6e8", transparent: true, opacity: 0.55, roughness: 0.06, envMapIntensity: 1.4 });
  const glacons = new THREE.Group();
  const cube = new RoundedBoxGeometry(0.44, 0.4, 0.44, 4, 0.1);
  [[-0.5, 0.06, 0.2], [0.12, 0.1, 0.55], [0.55, 0.04, -0.05], [-0.15, 0.14, -0.45], [0.05, 0.2, 0.02], [-0.62, 0, -0.32]].forEach(([x, y, z], i) => {
    const g = new THREE.Mesh(cube, glace);
    g.position.set(x, NIVEAU + y - 0.04, z);
    g.rotation.set(i * 0.7, i * 1.3, i * 0.4);
    g.renderOrder = 2;
    glacons.add(g);
  });
  tourne.add(glacons);

  // ---------- La buée
  const gouttes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 8, 6),
    new THREE.MeshStandardMaterial({ color: "#ffffff", transparent: true, opacity: 0.45, roughness: 0.04, envMapIntensity: 2 }),
    170,
  );
  const o = new THREE.Object3D();
  for (let i = 0; i < gouttes.count; i++) {
    const a = alea() * Math.PI * 2;
    const y = BAS + 0.2 + alea() * (NIVEAU - BAS);
    o.position.set(Math.sin(a) * (rayon(y) + 0.034), y, Math.cos(a) * (rayon(y) + 0.034));
    const s = 0.006 + alea() ** 3 * 0.026;
    o.lookAt(0, y, 0);
    o.scale.set(s, s * 1.35, s * 0.5);
    o.updateMatrix();
    gouttes.setMatrixAt(i, o.matrix);
  }
  gouttes.renderOrder = 4;
  tourne.add(gouttes);

  // ---------- L'autocollant devant, les mentions au dos
  const [sceau, dos] = await Promise.all([textureAutocollant(), textureDos(contenance)]);
  const etiquette = (t: THREE.Texture, y: number, h: number, angle: number, milieu: number) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(rayon(y + h / 2) + 0.042, rayon(y - h / 2) + 0.042, h, 64, 1, true, milieu - angle / 2, angle),
      new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.75, envMapIntensity: 0.25 }),
    );
    m.position.y = y;
    m.renderOrder = 5;
    return m;
  };
  tourne.add(etiquette(sceau, -0.28, 1.36, 1.36 / rayon(-0.28), 0), etiquette(dos, -0.25, 0.8, 1.28 / rayon(-0.25), Math.PI));

  // ---------- La paille
  const paille = new THREE.Mesh(
    new THREE.CylinderGeometry(0.078, 0.078, 3.9, 32),
    new THREE.MeshStandardMaterial({ color: "#1c1412", roughness: 0.22 }),
  );
  paille.position.set(0.06, 0.72, -0.05);
  paille.rotation.z = -0.17;
  tourne.add(paille);

  // ---------- Le couvercle bombé, percé pour la paille
  const couvercle = new THREE.Group();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(R_HAUT + 0.02, 96, 40, 0, Math.PI * 2, 0.4, Math.PI / 2 - 0.4), verre);
  dome.scale.y = 0.62;
  dome.renderOrder = 6;
  const trou = anneau((R_HAUT + 0.02) * Math.sin(0.4), (R_HAUT + 0.02) * Math.cos(0.4) * 0.62, 0.022);
  couvercle.add(dome, trou, anneau(R_HAUT + 0.07, 0, 0.05), anneau(R_HAUT + 0.03, 0.085, 0.02));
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
    peau.map = boisson(montre, etat.avoine);
    peau.needsUpdate = true;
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
    surLeGobelet: (x: number, y: number) => viser(x, y, [coque, dome]),
    surLeCouvercle: (x: number, y: number) => viser(x, y, [dome]),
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
