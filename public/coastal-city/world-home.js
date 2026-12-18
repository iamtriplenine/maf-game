/* MAF-WORLD-HOME-V2 : maison de depart de chaque joueur + appartement 2BHK du proprietaire (999).
   - Le quartier remplace des blocs d'immeubles (voir generateWorld). Chaque joueur recoit un emplacement fixe cote serveur.
   - Les facades sont dessinees en un seul maillage ; l'interieur meuble (home-flat.glb) n'est charge que pour les maisons proches.
   - L'emplacement du proprietaire (999) remplace le modele standard par ./home-owner-2bhk.glb et ses propres colliders.
   - Porte : ouverte (sans collision) pour le proprietaire et ses invites, fermee pour les autres. */
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

/* Blocs candidats (colonne, ligne). Seuls les blocs de type « immeubles » et sans terrain a vendre sont convertis. */
export const HOME_BLOCKS = new Set();
for (let bi = 0; bi <= 2; bi++) for (let bj = 0; bj <= 5; bj++) HOME_BLOCKS.add(bi + ',' + bj);

const H = 2.6, CELL_W = 12.4, CELL_D = 9.3;
const FACADES = ['#efe9dc', '#d9e4ee', '#e7c9c3', '#c8dccb', '#f1d99a', '#b9c4e8', '#d2d2d8', '#a9d6d0'];
const RGB = FACADES.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255));
const ROOF = [0.16, 0.17, 0.21], SLAB = [0.56, 0.56, 0.6], PATH = [0.8, 0.8, 0.84], TRIM = [0.94, 0.93, 0.9];
const DOOR_X0 = -0.55, DOOR_X1 = 0.65;

/* Mobilier plein (coordonnees locales x0,z0,x1,z1,hauteur) : lit, armoires, canape, table, bureau... */
const FURNITURE = [
  [-3.91, -1.67, -2.19, 0.53, 1.17], [-4.48, -1.96, -4.01, -0.74, 0.96], [-1.51, -1.91, -0.69, -1.44, 1.33],
  [-4.56, -0.11, -3.94, 1.11, 2.09], [-2.2, 1.32, -1.0, 1.78, 0.83], [-3.57, 1.3, -2.43, 1.8, 0.57],
  [1.15, -1.81, 3.65, -0.89, 1.05], [0.11, -0.38, 1.39, 0.88, 1.05], [4.09, -0.16, 4.41, 0.76, 2.09],
  [4.08, 0.95, 4.42, 2.0, 0.9], [1.3, 0.45, 3.3, 1.45, 0.83], [1.5, 1.62, 3.1, 1.98, 0.64],
  [1.36, -0.04, 1.84, 0.44, 1.06], [2.76, -0.04, 3.24, 0.44, 1.06], [0.66, 0.71, 1.14, 1.19, 1.06],
  [-0.35, -1.9, 1.05, -1.2, 0.81], [0.04, -1.11, 0.64, -0.48, 1.1]
];

/* Appartement 2BHK du proprietaire (999) : decalage local, murs + mobilier [x0,z0,x1,z1,hauteur]. */
const OWNER_OX = -5.05, OWNER_OZ = 5.0;
const OWNER_WALLS = [
  [0.00, -9.00, 0.25, -4.58, 3.0], [0.00, -3.57, 0.25, 0.00, 3.0],
  [0.00, -9.00, 11.00, -8.75, 3.0], [10.75, -9.00, 11.00, 0.00, 3.0], [0.00, -0.25, 11.00, 0.00, 3.0],
  [0.25, -4.85, 4.47, -4.75, 3.0], [5.83, -4.85, 9.45, -4.75, 3.0],
  [4.25, -8.75, 4.35, -5.83, 3.0], [4.25, -4.97, 4.35, -4.85, 3.0],
  [4.25, -6.65, 4.47, -6.55, 3.0], [5.33, -6.65, 6.15, -6.55, 3.0],
  [6.05, -8.75, 6.15, -6.13, 3.0], [6.05, -5.27, 6.15, -4.85, 3.0],
  [9.35, -8.75, 9.45, -7.23, 3.0], [9.35, -6.37, 9.45, -3.35, 3.0],
  [9.35, -6.25, 10.75, -6.15, 3.0],
  [6.55, -3.35, 7.27, -3.25, 3.0], [8.23, -3.35, 9.57, -3.25, 3.0], [10.43, -3.35, 10.75, -3.25, 3.0],
  [6.55, -3.35, 6.65, -3.03, 3.0], [6.55, -0.97, 6.65, -0.25, 3.0]
];
const OWNER_FURNITURE = [
  [1.20, -8.75, 3.00, -6.80, 0.90], [7.60, -8.75, 9.35, -7.10, 0.90],
  [0.25, -6.70, 0.85, -4.90, 2.40], [6.15, -8.75, 6.75, -7.10, 2.40],
  [0.25, -2.90, 1.05, -0.60, 1.00], [1.50, -2.30, 2.30, -1.30, 0.96], [4.30, -2.90, 5.90, -1.60, 0.96],
  [6.72, -0.84, 10.73, -0.27, 1.06], [10.16, -3.22, 10.73, -0.97, 1.06], [6.65, -3.24, 7.25, -2.60, 2.05],
  [5.55, -7.40, 6.05, -6.70, 1.02], [10.25, -6.90, 10.75, -6.25, 1.02],
  [10.25, -6.10, 10.75, -5.10, 2.20], [10.05, -5.00, 10.75, -4.30, 1.05],
  [5.51, -8.69, 5.99, -8.16, 0.90], [9.51, -8.69, 9.94, -8.31, 0.90]
];

const S = { lots: [], doorCol: [], wallRange: [], shellRange: [], glassRange: [], colIds: [], mesh: null, glassMesh: null, door: null, group: null, colAttr: null,
  me: null, owners: new Map(), guests: [], invited: [], access: new Set(), max: 0, full: false, loaded: false,
  template: null, loading: false, retryAt: 0, ownerSlot: null, ownerTemplate: null, ownerLoading: false, ownerRetryAt: 0,
  shown: new Map(), plates: [], next: 0, poll: 0, busy: false, spawned: false };
let CTX = null;

/* ---- plan du quartier : 12 maisons par bloc (3 colonnes x 4 rangees), porte vers le sud ---- */
export function homePlanBlock(x0, x1, z0, z1, bi, bj) {
  const cols = Math.max(1, Math.floor((x1 - x0) / CELL_W + 1e-6)), rows = Math.max(1, Math.floor((z1 - z0) / CELL_D + 1e-6));
  const cw = (x1 - x0) / cols, cd = (z1 - z0) / rows, out = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    out.push({ x: x0 + (c + 0.5) * cw, z: z0 + r * cd + 3.0, bi, bj });
  }
  return out;
}

function box(B, x0, y0, z0, x1, y1, z1, c) {
  const F = [
    [[0, 0, 1], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]],
    [[0, 0, -1], [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]],
    [[1, 0, 0], [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]],
    [[-1, 0, 0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]],
    [[0, 1, 0], [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]]];
  for (const f of F) {
    const base = B.p.length / 3;
    for (let i = 1; i <= 4; i++) { B.p.push(f[i][0], f[i][1], f[i][2]); B.n.push(f[0][0], f[0][1], f[0][2]); B.c.push(c[0], c[1], c[2]); }
    B.i.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
function geom(THREE, B) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
  g.setIndex(B.i);
  return g;
}

/* ---- facades + colliders : appele par generateWorld, une fois les lots connus ---- */
export function homeBuildShells(THREE, G, lots, base, addCollider) {
  S.lots = lots; S.doorCol = []; S.wallRange = []; S.shellRange = []; S.glassRange = []; S.colIds = [];
  S.ownerSlot = null; S.shown.forEach(v => v.removeFromParent()); S.shown.clear();
  S.group = null; S.mesh = null; S.glassMesh = null; S.door = null;
  if (!lots.length) return;
  const A = { p: [], n: [], c: [] }, W = { p: [], n: [], c: [] };
  A.i = []; W.i = [];
  const door = new THREE.InstancedMesh(new THREE.BoxGeometry(DOOR_X1 - DOOR_X0, 2.1, 0.1),
    new THREE.MeshLambertMaterial({ color: 0x3a2a4a }), lots.length);
  const m4 = new THREE.Matrix4();
  lots.forEach((L, i) => {
    L.doorX = L.x + (DOOR_X0 + DOOR_X1) / 2; L.doorZ = L.z + 2.2;
    delete L.spotX; delete L.spotZ; delete L.owner2bhk;
    const X = L.x, Z = L.z, Y = base, w = RGB[i % 8];
    const b = (x0, y0, z0, x1, y1, z1, c, T) => box(T || A, X + x0, Y + y0, Z + z0, X + x1, Y + y1, Z + z1, c);
    const a0 = A.p.length, w0 = W.p.length, v0 = A.c.length, cids = [];
    const putCol = (x0, z0, x1, z1, y1) => cids.push(addCollider(x0, z0, x1, z1, y1, 1));
    // murs (le modele 3D n'a ni facade, ni toit, ni porte d'entree)
    b(-4.8, 0, -2.2, -3.3, H, -2.06, w); b(-3.3, 0, -2.2, -1.9, 0.9, -2.06, w); b(-3.3, 2.1, -2.2, -1.9, H, -2.06, w);
    b(-1.9, 0, -2.2, 4.8, H, -2.06, w);                                  // mur du fond, fenetre de la chambre
    b(-4.8, 0, -2.06, -4.66, H, 2.2, w); b(4.66, 0, -2.06, 4.8, H, 2.2, w);
    b(-4.66, 0, 2.0, -3.9, H, 2.2, w); b(-1.5, 0, 2.0, DOOR_X0, H, 2.2, w);        // facade : chambre
    b(-3.9, 0, 2.0, -1.5, 0.9, 2.2, w); b(-3.9, 2.1, 2.0, -1.5, H, 2.2, w);
    b(DOOR_X0, 2.1, 2.0, DOOR_X1, H, 2.2, w);                                    // linteau
    b(DOOR_X1, 0, 2.0, 1.5, H, 2.2, w); b(4.0, 0, 2.0, 4.66, H, 2.2, w);          // facade : salon
    b(1.5, 0, 2.0, 4.0, 0.9, 2.2, w); b(1.5, 2.1, 2.0, 4.0, H, 2.2, w);
    S.wallRange[i] = [v0, A.c.length];
    b(-5.0, H, -2.4, 5.0, H + 0.2, 2.4, ROOF);                                    // toit
    b(-4.66, 0, -2.0, 4.66, 0.05, 2.0, SLAB);                                     // dalle (sous le sol du modele)
    b(DOOR_X0 - 0.05, 0, 2.0, DOOR_X0, 2.1, 2.24, TRIM); b(DOOR_X1, 0, 2.0, DOOR_X1 + 0.05, 2.1, 2.24, TRIM);
    b(DOOR_X0, 0.05, 2.2, DOOR_X1, 0.07, 3.0, PATH);                               // seuil
    b(DOOR_X0, 0, 3.0, DOOR_X1, 0.04, 5.6, PATH);                                  // allee jusqu'au trottoir
    // vitres (transparentes)
    const g = [0.62, 0.82, 0.93];
    b(-3.3, 0.9, -2.13, -1.9, 2.1, -2.11, g, W); b(-3.9, 0.9, 2.08, -1.5, 2.1, 2.1, g, W); b(1.5, 0.9, 2.08, 4.0, 2.1, 2.1, g, W);
    S.shellRange[i] = [a0, A.p.length]; S.glassRange[i] = [w0, W.p.length];
    // colliders : murs (la facade est pleine sauf la porte), cloison, mobilier
    const cy = base + H;
    putCol(X - 4.8, Z - 2.2, X + 4.8, Z - 1.92, cy);
    putCol(X - 4.8, Z - 2.2, X - 4.52, Z + 2.2, cy); putCol(X + 4.52, Z - 2.2, X + 4.8, Z + 2.2, cy);
    putCol(X - 4.8, Z + 2.0, X + DOOR_X0, Z + 2.2, cy); putCol(X + DOOR_X1, Z + 2.0, X + 4.8, Z + 2.2, cy);
    putCol(X - 0.66, Z - 2.0, X - 0.52, Z - 0.5, cy); putCol(X - 0.66, Z + 0.5, X - 0.52, Z + 2.0, cy);
    for (const f of FURNITURE) putCol(X + f[0], Z + f[1], X + f[2], Z + f[3], base + f[4]);
    S.colIds[i] = cids;
    const dk = addCollider(X + DOOR_X0, Z + 2.0, X + DOOR_X1, Z + 2.2, base + 2.1, 1);
    S.doorCol[i] = { k: dk, x0: X + DOOR_X0, z0: Z + 2.0, x1: X + DOOR_X1, z1: Z + 2.2 };
    m4.makeTranslation(L.doorX, base + 1.05, Z + 2.1); door.setMatrixAt(i, m4);
  });
  const grp = new THREE.Group(); grp.name = 'home-quarter';
  const mesh = new THREE.Mesh(geom(THREE, A), new THREE.MeshLambertMaterial({ vertexColors: true }));
  mesh.frustumCulled = false; mesh.receiveShadow = true; grp.add(mesh);
  const glass = new THREE.Mesh(geom(THREE, W), new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false }));
  glass.frustumCulled = false; grp.add(glass);
  door.frustumCulled = false; grp.add(door);
  G.add(grp);
  S.group = grp; S.mesh = mesh; S.glassMesh = glass; S.door = door; S.colAttr = mesh.geometry.getAttribute('color'); S.base = base;
  S.THREE = THREE; S.col = null;
  paint(); applyDoors();
}

/* ---- couleurs de facade et portes (selon les droits du joueur) ---- */
function colorOf(i) {
  const o = S.owners.get(i);
  return RGB[(o ? o.facade : i) % 8];
}
function paint() {
  if (!S.colAttr) return;
  const a = S.colAttr.array;
  S.lots.forEach((L, i) => {
    const c = colorOf(i), r = S.wallRange[i];
    for (let k = r[0]; k < r[1]; k += 3) { a[k] = c[0]; a[k + 1] = c[1]; a[k + 2] = c[2]; }
  });
  S.colAttr.needsUpdate = true;
}
function collapseRange(mesh, range) {
  if (!mesh || !range) return;
  const pos = mesh.geometry.getAttribute('position');
  if (!pos) return;
  const a = pos.array;
  for (let k = range[0]; k < range[1]; k += 3) { a[k] = 0; a[k + 1] = -999; a[k + 2] = 0; }
  pos.needsUpdate = true;
}
function applyOwnerSlot(slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= S.lots.length || S.ownerSlot != null) return;
  S.ownerSlot = slot;
  collapseRange(S.mesh, S.shellRange[slot]);
  collapseRange(S.glassMesh, S.glassRange[slot]);
  const prev = S.shown.get(slot);
  if (prev) { prev.removeFromParent(); S.shown.delete(slot); }
  const col = CTX && CTX.col;
  if (col) {
    for (const k of (S.colIds[slot] || [])) col.x0[k] = col.z0[k] = col.x1[k] = col.z1[k] = NaN;
    const dc = S.doorCol[slot];
    if (dc) col.x0[dc.k] = col.z0[dc.k] = col.x1[dc.k] = col.z1[dc.k] = NaN;
  }
  const L = S.lots[slot], ox = L.x + OWNER_OX, oz = L.z + OWNER_OZ;
  L.owner2bhk = { ox, oz };
  L.doorX = ox + 0.125; L.doorZ = oz - 4.075;
  L.spotX = ox - 1.65; L.spotZ = oz - 4.075;
  if (CTX && CTX.addCollider) {
    for (const b of OWNER_WALLS) CTX.addCollider(ox + b[0], oz + b[1], ox + b[2], oz + b[3], S.base + 0.22 + b[4]);
    for (const b of OWNER_FURNITURE) CTX.addCollider(ox + b[0], oz + b[1], ox + b[2], oz + b[3], S.base + 0.22 + b[4]);
    const dk = CTX.addCollider(ox + 0.08, oz - 4.58, ox + 0.22, oz - 3.57, S.base + 2.3);
    S.doorCol[slot] = { k: dk, x0: ox + 0.08, z0: oz - 4.58, x1: ox + 0.22, z1: oz - 3.57 };
  }
  if (CTX && CTX.rebuild) CTX.rebuild();
  loadOwnerTemplate();
}
function syncOwnerDoor(open) {
  if (S.ownerSlot == null) return;
  const o = S.shown.get(S.ownerSlot);
  if (!o) return;
  o.traverse(c => {
    if (!c.name) return;
    if (/^Front[_ ]door[_ ]leaf$/i.test(c.name) || /^Door[_ ]handle$/i.test(c.name)) c.visible = !open;
  });
}
function applyDoors() {
  if (!S.door || !CTX) return;
  const col = CTX.col, THREE = S.THREE, m4 = new THREE.Matrix4(), z = new THREE.Matrix4().makeScale(0, 0, 0);
  S.lots.forEach((L, i) => {
    const d = S.doorCol[i], open = S.access.has(i);
    if (col && d) {
      col.x0[d.k] = open ? 1e7 : d.x0; col.x1[d.k] = open ? 1e7 : d.x1;
      col.z0[d.k] = open ? 1e7 : d.z0; col.z1[d.k] = open ? 1e7 : d.z1;
    }
    if (i === S.ownerSlot) { S.door.setMatrixAt(i, z); syncOwnerDoor(open); }
    else if (open) S.door.setMatrixAt(i, z);
    else { m4.makeTranslation(L.doorX, S.base + 1.05, L.z + 2.1); S.door.setMatrixAt(i, m4); }
  });
  S.door.instanceMatrix.needsUpdate = true;
}

/* ---- serveur ---- */
async function api(path, method, body) {
  const a = CTX.auth();
  const r = await fetch(a.api + '/api/world/home' + path, { method: method || 'GET', cache: 'no-store',
    headers: Object.assign({ Authorization: 'Bearer ' + a.token }, body ? { 'Content-Type': 'application/json' } : {}),
    body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Service indisponible.');
  return j;
}
async function refresh() {
  if (S.busy || !CTX.ready()) return;
  S.busy = true;
  try {
    const j = await api('/state');
    S.max = j.max; S.full = !!j.full; S.me = j.mine; S.guests = j.guests || []; S.invited = j.invited || [];
    S.owners = new Map((j.owners || []).map(o => [o.slot, { name: o.name, facade: o.facade }]));
    S.access = new Set();
    if (j.mine && j.mine.slot < S.lots.length) S.access.add(j.mine.slot);
    for (const g of S.invited) if (g.slot < S.lots.length) S.access.add(g.slot);
    if (Number.isInteger(j.ownerSlot)) applyOwnerSlot(j.ownerSlot);
    S.loaded = true;
    paint(); applyDoors(); syncPlaces(); drawPage();
    if (j.mine && j.mine.created && !S.spawned && j.mine.slot < S.lots.length) { S.spawned = true; goHome(true); }
  } catch (e) { /* hors ligne : on reessaie plus tard */ }
  S.busy = false;
}
function myLot() { return S.me && S.me.slot < S.lots.length ? S.lots[S.me.slot] : null; }
function spot(L) { return L.spotX != null ? { x: L.spotX, z: L.spotZ } : { x: L.doorX, z: L.doorZ + 1.6 }; }
function goHome(silent) {
  const L = myLot();
  if (!L) return CTX.toast(S.full ? 'Le quartier est complet.' : 'Ta maison n’est pas encore prête.', 'bad');
  if (!CTX.canMove()) return CTX.toast('Descends de ton véhicule pour rentrer chez toi.', 'bad');
  const p = spot(L); CTX.teleport(p.x, p.z);
  if (!silent) CTX.toast('Tu es chez toi.');
}

/* ---- lieux de la carte : « Ma maison » et maisons ou l'on est invite ---- */
function syncPlaces() {
  const P = CTX.places;
  for (let i = P.length - 1; i >= 0; i--) if (P[i].home) P.splice(i, 1);
  const L = myLot();
  if (L) { const p = spot(L); P.push({ label: 'Ma maison', icon: '⌂', x: p.x, z: p.z, home: true }); }
  for (const g of S.invited) { const l = S.lots[g.slot]; if (l) { const p = spot(l); P.push({ label: 'Chez ' + g.name, icon: '⌂', x: p.x, z: p.z, home: true }); } }
}
export function homeMapDraw(c, toS) {
  if (!S.lots.length) return;
  c.save();
  c.fillStyle = 'rgba(255,90,170,.28)'; c.strokeStyle = 'rgba(255,120,190,.6)'; c.lineWidth = 1;
  c.beginPath();
  S.lots.forEach((L, i) => {
    const x0 = i === S.ownerSlot && L.owner2bhk ? L.owner2bhk.ox : L.x - 4.8;
    const x1 = i === S.ownerSlot && L.owner2bhk ? L.owner2bhk.ox + 11 : L.x + 4.8;
    const z0 = i === S.ownerSlot && L.owner2bhk ? L.owner2bhk.oz - 9 : L.z - 2.2;
    const z1 = i === S.ownerSlot && L.owner2bhk ? L.owner2bhk.oz : L.z + 2.2;
    const a = toS(x0, z0), b = toS(x1, z0), d = toS(x1, z1), e = toS(x0, z1);
    c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.lineTo(e[0], e[1]); c.closePath();
  });
  c.fill(); c.stroke();
  c.lineWidth = 2; c.lineJoin = 'round';
  S.access.forEach(i => {
    const L = S.lots[i]; if (!L) return;
    const p = toS(L.x, L.z), mine = S.me && S.me.slot === i;
    c.fillStyle = mine ? '#25e6f4' : '#ff3f8e'; c.strokeStyle = '#0e0626';
    c.beginPath(); c.moveTo(p[0], p[1] - 6); c.lineTo(p[0] + 6, p[1]); c.lineTo(p[0] + 4, p[1]); c.lineTo(p[0] + 4, p[1] + 5);
    c.lineTo(p[0] - 4, p[1] + 5); c.lineTo(p[0] - 4, p[1]); c.lineTo(p[0] - 6, p[1]); c.closePath(); c.stroke(); c.fill();
  });
  c.restore();
}

/* ---- interieurs : charges seulement pour les maisons proches ---- */
async function loadTemplate() {
  if (S.template || S.loading || Date.now() < S.retryAt) return;
  S.loading = true;
  try {
    const g = await new GLTFLoader().loadAsync(new URL('./home-flat.glb', document.baseURI).href);
    const seen = new Set();
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = false;
      const m = o.material;
      if (m && !seen.has(m) && m.color && m.emissive) {          // l'interieur reste lisible meme sans soleil
        seen.add(m); m.emissive.copy(m.color).multiplyScalar(0.28); if (m.map) m.emissiveMap = m.map;
      }
    });
    S.template = g.scene;
  } catch (e) { S.retryAt = Date.now() + 15000; }
  S.loading = false;
}
async function loadOwnerTemplate() {
  if (S.ownerTemplate || S.ownerLoading || Date.now() < S.ownerRetryAt) return;
  S.ownerLoading = true;
  try {
    const g = await new GLTFLoader().loadAsync(new URL('./home-owner-2bhk.glb', document.baseURI).href);
    const seen = new Set();
    g.scene.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = false;
      const m = o.material;
      if (m && !seen.has(m)) {
        seen.add(m);
        if (m.transmission > 0) {
          m.transmission = 0; m.transparent = true; m.opacity = 0.32; m.depthWrite = false; m.needsUpdate = true;
        }
        if (!m.transparent && m.color && m.emissive) {
          m.emissive.copy(m.color).multiplyScalar(0.28); if (m.map) m.emissiveMap = m.map;
        }
      }
    });
    S.ownerTemplate = g.scene;
  } catch (e) { S.ownerRetryAt = Date.now() + 15000; }
  S.ownerLoading = false;
}
function plate(i) {
  const THREE = S.THREE, cv = document.createElement('canvas'); cv.width = 256; cv.height = 64;
  const tex = new THREE.CanvasTexture(cv), sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sp.scale.set(2.8, 0.7, 1); sp.userData = { cv, tex, text: '' }; sp.renderOrder = 5;
  return sp;
}
function setPlate(sp, text) {
  if (sp.userData.text === text) return;
  sp.userData.text = text;
  const c = sp.userData.cv.getContext('2d');
  c.clearRect(0, 0, 256, 64);
  c.fillStyle = 'rgba(14,6,38,.86)'; c.strokeStyle = '#25e6f4'; c.lineWidth = 3;
  c.beginPath(); c.roundRect(3, 8, 250, 48, 14); c.fill(); c.stroke();
  c.fillStyle = '#ffffff'; c.font = '700 22px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text.length > 22 ? text.slice(0, 21) + '…' : text, 128, 33);
  sp.userData.tex.needsUpdate = true;
}
function streamNear() {
  const px = CTX.player().x, pz = CTX.player().z;
  const near = [];
  for (let i = 0; i < S.lots.length; i++) {
    const d = Math.hypot(S.lots[i].x - px, S.lots[i].z - pz);
    if (d < 70) near.push([d, i]);
  }
  near.sort((a, b) => a[0] - b[0]);
  if (near.length) loadTemplate();
  if (S.ownerSlot != null) loadOwnerTemplate();
  const want = new Set(near.filter(n => n[0] < 36 && (n[1] === S.ownerSlot ? !!S.ownerTemplate : !!S.template)).slice(0, 3).map(n => n[1]));
  for (const [i, o] of S.shown) if (!want.has(i)) { o.removeFromParent(); S.shown.delete(i); }
  for (const i of want) if (!S.shown.has(i)) {
    const L = S.lots[i];
    if (i === S.ownerSlot && L.owner2bhk) {
      const o = S.ownerTemplate.clone(true);
      o.position.set(L.owner2bhk.ox, S.base, L.owner2bhk.oz);
      CTX.scene().add(o); S.shown.set(i, o);
      syncOwnerDoor(S.access.has(i));
    } else {
      const o = S.template.clone(true);
      o.position.set(L.x, S.base, L.z); CTX.scene().add(o); S.shown.set(i, o);
    }
  }
  // plaques : nom du proprietaire au-dessus de la porte, pour les 3 maisons les plus proches
  const THREE = S.THREE, show = near.filter(n => n[0] < 26).slice(0, 3);
  while (S.plates.length < 3) { const sp = plate(); sp.visible = false; CTX.scene().add(sp); S.plates.push(sp); }
  S.plates.forEach((sp, k) => {
    const n = show[k];
    if (!n) { sp.visible = false; return; }
    const L = S.lots[n[1]], o = S.owners.get(n[1]);
    setPlate(sp, o ? (S.me && S.me.slot === n[1] ? 'Chez toi' : 'Maison de ' + o.name) : 'Maison libre');
    if (n[1] === S.ownerSlot) sp.position.set(L.doorX - 0.35, S.base + 3.45, L.doorZ);
    else sp.position.set(L.doorX, S.base + 3.3, L.doorZ + 0.4);
    sp.visible = true;
  });
}
export function homeGroundY(x, z) {
  if (S.ownerSlot == null) return null;
  const L = S.lots[S.ownerSlot];
  if (!L || !L.owner2bhk) return null;
  const lx = x - L.owner2bhk.ox, lz = z - L.owner2bhk.oz;
  if (lx >= -0.05 && lx <= 11.05 && lz >= -9.05 && lz <= 1.55) return S.base + 0.22;
  if (lx >= -0.95 && lx < -0.05 && lz >= -4.80 && lz <= -3.35) return S.base + 0.14;
  return null;
}
export function homePrompt() {
  const p = CTX && CTX.player();
  if (!p || p.mode !== 'walk' || !S.loaded) return '';
  for (let i = 0; i < S.lots.length; i++) {
    const L = S.lots[i];
    const near = i === S.ownerSlot
      ? (p.x > L.doorX - 3.0 && p.x < L.doorX + 0.5 && Math.abs(p.z - L.doorZ) < 2.2)
      : (Math.abs(p.x - L.doorX) < 2.4 && p.z > L.doorZ - 0.2 && p.z < L.doorZ + 3.2);
    if (near && !S.access.has(i)) {
      const o = S.owners.get(i);
      return o ? 'Maison de ' + esc(o.name) + ' · porte fermée (invités seulement)' : 'Maison libre · porte fermée';
    }
  }
  return '';
}

export function homeTick() {
  if (!CTX || !S.lots.length) return;
  const now = Date.now();
  if (now < S.next) return;
  S.next = now + 400;
  try { streamNear(); } catch (e) { /* ne bloque jamais le jeu */ }
  if (now > S.poll) { S.poll = now + (S.loaded ? 30000 : 4000); refresh(); }
}
export function createHomeSystem(ctx) { CTX = ctx; buildPhone(); applyDoors(); }
export function homeSlotLabel(i) {
  const L = S.lots[i]; if (!L) return '';
  const blocks = [...new Set(S.lots.map(l => l.bi + ',' + l.bj))], b = blocks.indexOf(L.bi + ',' + L.bj);
  return 'Résidence ' + String.fromCharCode(65 + b % 26) + ' · n° ' + (i % 12 + 1);
}

/* ---- app « Maison » du telephone ---- */
const esc = s => String(s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
const IC = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 11.5L12 4l8.5 7.5M6 10v9.5h12V10M10 19.5v-5h4v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  pin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s6.5-6.1 6.5-11A6.5 6.5 0 005.5 10c0 4.9 6.5 11 6.5 11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="10" r="2.3" fill="currentColor"/></svg>',
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
};
const PH = { page: null, body: null, msg: '', tries: 0 };
function buildPhone() {
  const page = document.querySelector('#mafPhone .mp-page');
  if (!page) { if (PH.tries++ < 240) setTimeout(buildPhone, 500); return; }
  if (PH.page) return;
  const st = document.createElement('style');
  st.textContent = '#mafPhone .mh{display:none;position:absolute;inset:0;z-index:1;flex-direction:column;background:#05030F;color:#f2efff;text-align:left}' +
    '#mafPhone .mp-page[data-app=maison] .mh{display:flex}#mafPhone .mp-page[data-app=maison] .mp-exit{display:none}' +
    '#mafPhone .mp-page[data-app=maison] .mp-homebtn i{background:#fff}' +
    '#mafPhone .mh-top{flex:none;height:42px;padding:2px 22px 0;font-size:15px;font-weight:700;line-height:38px}' +
    '#mafPhone .mh-body{flex:1;min-height:0;overflow-y:auto;padding:0 12px 40px;font:600 12px/16px system-ui,sans-serif;-webkit-overflow-scrolling:touch}' +
    '#mafPhone .mh-title{margin:2px 2px 8px;font:800 21px/24px system-ui,sans-serif;letter-spacing:-.3px}' +
    '#mafPhone .mh-card{padding:11px 12px;margin-bottom:9px;border:1px solid rgba(150,120,255,.4);border-radius:16px;background:#120a2e}' +
    '#mafPhone .mh-addr{font:800 16px/20px system-ui,sans-serif;color:#25e6f4}#mafPhone .mh-sub{color:#b9a8ff;margin-top:2px}' +
    '#mafPhone .mh-h{margin:12px 2px 6px;font:800 11px/14px system-ui,sans-serif;letter-spacing:.8px;text-transform:uppercase;color:#b9a8ff}' +
    '#mafPhone .mh-row{display:flex;gap:7px;margin-top:9px}' +
    '#mafPhone .mh-btn{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;padding:9px 6px;border:1px solid rgba(37,230,244,.6);border-radius:12px;background:rgba(37,230,244,.12);color:#25e6f4;font:800 12px/14px system-ui,sans-serif;cursor:pointer}' +
    '#mafPhone .mh-btn.pk{border-color:rgba(255,63,142,.65);background:rgba(255,63,142,.12);color:#ff3f8e}' +
    '#mafPhone .mh-btn svg,#mafPhone .mh-ic svg{width:16px;height:16px}' +
    '#mafPhone .mh-sw{display:grid;grid-template-columns:repeat(8,1fr);gap:6px}' +
    '#mafPhone .mh-sw button{aspect-ratio:1;border:2px solid transparent;border-radius:50%;padding:0;cursor:pointer}' +
    '#mafPhone .mh-sw button[aria-pressed=true]{border-color:#fff;box-shadow:0 0 0 2px #ff3f8e}' +
    '#mafPhone .mh-g{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid rgba(150,120,255,.2)}' +
    '#mafPhone .mh-g span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '#mafPhone .mh-ic{display:grid;place-items:center;width:30px;height:30px;padding:0;border:1px solid rgba(150,120,255,.5);border-radius:9px;background:rgba(24,10,60,.9);color:#fff;cursor:pointer}' +
    '#mafPhone .mh-add{display:flex;gap:6px;margin-top:8px}' +
    '#mafPhone .mh-add input{flex:1;min-width:0;padding:8px 10px;border:1px solid rgba(150,120,255,.5);border-radius:11px;background:#0b0620;color:#fff;font:600 16px/18px system-ui,sans-serif;outline:0}' +
    '#mafPhone .mh-msg{min-height:16px;margin-top:6px;color:#ffd65a}#mafPhone .mh-none{color:#8d82b8;padding:4px 0}';
  document.head.appendChild(st);
  const el = document.createElement('div');
  el.className = 'mh';
  el.innerHTML = '<div class="mh-top"></div><div class="mh-body"></div>';
  page.appendChild(el);
  PH.page = page; PH.body = el.querySelector('.mh-body'); PH.top = el.querySelector('.mh-top');
  new MutationObserver(() => { if (page.getAttribute('data-app') === 'maison') { PH.msg = ''; drawPage(); refresh(); } })
    .observe(page, { attributes: true, attributeFilter: ['data-app'] });
  el.addEventListener('click', onPage);
  el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input')) addGuest(); });
}
function drawPage() {
  if (!PH.body || PH.page.getAttribute('data-app') !== 'maison') return;
  const keep = PH.body.querySelector('input'), typed = keep ? keep.value : '', top = PH.body.scrollTop;
  PH.top.textContent = new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  let h = '<div class="mh-title">Maison</div>';
  const L = myLot();
  if (!S.loaded) h += '<div class="mh-card"><div class="mh-sub">Chargement de ta maison…</div></div>';
  else if (!S.me) h += '<div class="mh-card"><div class="mh-addr">Quartier complet</div><div class="mh-sub">Aucune maison libre pour le moment.</div></div>';
  else if (!L) h += '<div class="mh-card"><div class="mh-addr">Maison n° ' + (S.me.slot + 1) + '</div><div class="mh-sub">Elle apparaîtra dans le quartier à la prochaine mise à jour du monde.</div></div>';
  else {
    const isOwnerHome = S.me.slot === S.ownerSlot;
    h += '<div class="mh-card"><div class="mh-addr">' + esc(homeSlotLabel(S.me.slot)) + '</div><div class="mh-sub">' +
      (isOwnerHome ? 'Résidence propriétaire · appartement 2BHK meublé' : 'Ta maison de départ · appartement meublé') + '</div>' +
      '<div class="mh-row"><button type="button" class="mh-btn" data-a="go">' + IC.home + 'Rentrer</button><button type="button" class="mh-btn pk" data-a="route">' + IC.pin + 'Itinéraire</button></div></div>';
    if (!isOwnerHome) {
      h += '<div class="mh-h">Couleur de la façade</div><div class="mh-card"><div class="mh-sw">' +
        FACADES.map((c, i) => '<button type="button" data-a="color" data-c="' + i + '" style="background:' + c + '" aria-label="Couleur ' + (i + 1) + '" aria-pressed="' + (S.me.facade === i) + '"></button>').join('') + '</div></div>';
    }
    h += '<div class="mh-h">Invités (' + S.guests.length + '/10)</div><div class="mh-card">' +
      (S.guests.length ? S.guests.map(g => '<div class="mh-g"><span>' + esc(g.name) + '</span><button type="button" class="mh-ic" data-a="del" data-id="' + esc(g.id) + '" aria-label="Retirer ' + esc(g.name) + '">' + IC.x + '</button></div>').join('') : '<div class="mh-none">Personne pour l’instant. Un invité peut entrer chez toi quand tu n’es pas là.</div>') +
      '<div class="mh-add"><input type="text" placeholder="Pseudo ou ID à 5 chiffres" maxlength="40" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Pseudo ou ID du joueur invité"><button type="button" class="mh-ic" data-a="add" aria-label="Inviter">' + IC.plus + '</button></div><div class="mh-msg" role="status">' + esc(PH.msg) + '</div></div>';
  }
  if (S.invited.length) h += '<div class="mh-h">Invitations reçues</div><div class="mh-card">' +
    S.invited.map(g => '<div class="mh-g"><span>Chez ' + esc(g.name) + '</span><button type="button" class="mh-ic" data-a="visit" data-s="' + g.slot + '" aria-label="Itinéraire chez ' + esc(g.name) + '">' + IC.pin + '</button></div>').join('') + '</div>';
  PH.body.innerHTML = h;
  PH.body.scrollTop = top;
  const inp = PH.body.querySelector('input'); if (inp) inp.value = typed;
}
async function addGuest() {
  const inp = PH.body.querySelector('input'), who = inp ? inp.value.trim() : '';
  if (!who) return;
  try { await api('/guests', 'POST', { who }); PH.msg = 'Invité ajouté.'; if (inp) inp.value = ''; }
  catch (e) { PH.msg = e.message; }
  S.busy = false; await refresh(); drawPage();
}
async function onPage(e) {
  const b = e.target.closest('[data-a]');
  if (!b) return;
  const a = b.dataset.a, L = myLot();
  if (a === 'go') goHome(false);
  else if (a === 'route' && L) { const p = spot(L); CTX.route(p.x, p.z, 'Ma maison'); }
  else if (a === 'visit') { const l = S.lots[+b.dataset.s]; if (l) { const p = spot(l); CTX.route(p.x, p.z, 'Maison invitée'); } }
  else if (a === 'add') addGuest();
  else if (a === 'del') { try { await api('/guests/' + encodeURIComponent(b.dataset.id), 'DELETE'); PH.msg = 'Invité retiré.'; } catch (x) { PH.msg = x.message; } S.busy = false; await refresh(); drawPage(); }
  else if (a === 'color') { try { await api('/facade', 'POST', { color: +b.dataset.c }); PH.msg = ''; } catch (x) { PH.msg = x.message; } S.busy = false; await refresh(); drawPage(); }
}
