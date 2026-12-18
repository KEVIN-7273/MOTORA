import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

const box = document.getElementById("engine");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

/* ===== Sahna, kamera, yorug'lik ===== */
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
box.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
camera.position.set(6.6, 4.1, 7.2);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.1, 0);
controls.enableDamping = true;
controls.enableZoom = false;
controls.enablePan = false;
controls.autoRotate = !reduceMotion.matches;
controls.autoRotateSpeed = 0.7;

scene.add(new THREE.HemisphereLight(0xffffff, 0xdbe8f4, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(4, 9, 6);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.left = -5;
sun.shadow.camera.right = 5;
sun.shadow.camera.top = 5;
sun.shadow.camera.bottom = -5;
scene.add(sun);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(30, 30),
  new THREE.ShadowMaterial({ opacity: 0.1 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = -1.25;
ground.receiveShadow = true;
scene.add(ground);

/* ===== Materiallar (och ranglar) ===== */
const steel = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.55, roughness: 0.3 });
const darkSteel = new THREE.MeshStandardMaterial({ color: 0xbfcbd7, metalness: 0.5, roughness: 0.35 });
const accent = new THREE.MeshStandardMaterial({ color: 0x1f6fb2, metalness: 0.5, roughness: 0.3 });
const skyBlue = new THREE.MeshStandardMaterial({ color: 0x7db7e6, metalness: 0.4, roughness: 0.3 });
const glass = new THREE.MeshPhysicalMaterial({
  color: 0xcfe6f7,
  roughness: 0.08,
  metalness: 0,
  transparent: true,
  opacity: 0.16,
  depthWrite: false,
  side: THREE.DoubleSide,
});
const edgeLine = new THREE.LineBasicMaterial({ color: 0x7db7e6, transparent: true, opacity: 0.8 });

const shadowy = (mesh) => {
  mesh.castShadow = true;
  return mesh;
};

/* ===== O'lchamlar ===== */
const CYL = 4; // silindrlar soni
const GAP = 1.1; // silindrlar orasidagi masofa
const R = 0.42; // tirsak radiusi (krivoship)
const L = 1.45; // shatun uzunligi
const BORE = 0.4; // porshen radiusi
const POWER_AT = [0, 540, 180, 360].map((d) => THREE.MathUtils.degToRad(d)); // 1-3-4-2 tartibi
const xOf = (i) => (i - (CYL - 1) / 2) * GAP;
const engine = new THREE.Group();
scene.add(engine);

/* ===== Blok va golovka (shaffof) ===== */
const addGlassBox = (w, h, d, y) => {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, glass);
  mesh.position.y = y;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeLine);
  edges.position.y = y;
  engine.add(mesh, edges);
};
addGlassBox(CYL * GAP + 0.3, 1.55, 1.2, 1.62); // blok
addGlassBox(CYL * GAP + 0.3, 0.42, 1.2, 2.62); // golovka

const sleeveGeo = new THREE.CylinderGeometry(BORE + 0.03, BORE + 0.03, 1.5, 48, 1, true);
for (let i = 0; i < CYL; i++) {
  const sleeve = new THREE.Mesh(sleeveGeo, glass);
  sleeve.position.set(xOf(i), 1.65, 0);
  const ring = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(BORE + 0.03, BORE + 0.03, 1.5, 24, 1)), edgeLine);
  ring.position.copy(sleeve.position);
  engine.add(sleeve, ring);
}

/* ===== Tirsakli val ===== */
const crank = new THREE.Group();
engine.add(crank);
const journal = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, CYL * GAP + 1.2, 32), steel));
journal.rotation.z = Math.PI / 2;
crank.add(journal);

const cheeks = [];
const webGeo = new THREE.BoxGeometry(0.12, R + 0.36, 0.42);
const weightGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.12, 32, 1, false, Math.PI / 2, Math.PI);
const pinGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.5, 24);
for (let i = 0; i < CYL; i++) {
  const g = new THREE.Group();
  g.position.x = xOf(i);
  [-0.27, 0.27].forEach((dx) => {
    const web = shadowy(new THREE.Mesh(webGeo, darkSteel));
    web.position.set(dx, (R + 0.36) / 2 - 0.18, 0);
    const weight = shadowy(new THREE.Mesh(weightGeo, darkSteel));
    weight.rotation.z = Math.PI / 2;
    weight.position.set(dx, -0.05, 0);
    g.add(web, weight);
  });
  const pin = shadowy(new THREE.Mesh(pinGeo, steel));
  pin.rotation.z = Math.PI / 2;
  pin.position.y = R;
  g.add(pin);
  engine.add(g);
  cheeks.push(g);
}

// Maxovik va shkiv
const flywheel = new THREE.Group();
const disc = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.16, 64), accent));
disc.rotation.z = Math.PI / 2;
flywheel.add(disc);
for (let k = 0; k < 6; k++) {
  const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 16), steel);
  bolt.rotation.z = Math.PI / 2;
  const a = (k / 6) * Math.PI * 2;
  bolt.position.set(0, Math.cos(a) * 0.6, Math.sin(a) * 0.6);
  flywheel.add(bolt);
}
flywheel.position.x = -(CYL * GAP) / 2 - 0.55;
engine.add(flywheel);

const pulley = new THREE.Group();
const pDisc = shadowy(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.22, 48), skyBlue));
pDisc.rotation.z = Math.PI / 2;
const pMark = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.06), steel);
pMark.position.y = 0.22;
pulley.add(pDisc, pMark);
pulley.position.x = (CYL * GAP) / 2 + 0.5;
engine.add(pulley);

/* ===== Porshen, shatun, klapan, uchqun ===== */
const pistonGeo = new THREE.CylinderGeometry(BORE, BORE, 0.46, 48);
const ringGeo = new THREE.TorusGeometry(BORE + 0.002, 0.012, 8, 48);
const rodGeo = new THREE.CylinderGeometry(0.06, 0.09, L, 16);
const bigEndGeo = new THREE.TorusGeometry(0.15, 0.05, 12, 32);
const stemGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.5, 12);
const valveHeadGeo = new THREE.CylinderGeometry(0.11, 0.06, 0.04, 24);

const parts = [];
for (let i = 0; i < CYL; i++) {
  const piston = new THREE.Group();
  piston.add(shadowy(new THREE.Mesh(pistonGeo, steel)));
  [0.12, 0.17].forEach((y) => {
    const ring = new THREE.Mesh(ringGeo, darkSteel);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    piston.add(ring);
  });

  const rod = shadowy(new THREE.Mesh(rodGeo, skyBlue));
  const bigEnd = new THREE.Mesh(bigEndGeo, skyBlue);
  bigEnd.rotation.y = Math.PI / 2;

  const valves = [-0.17, 0.17].map((z) => {
    const v = new THREE.Group();
    const stem = new THREE.Mesh(stemGeo, steel);
    stem.position.y = 0.25;
    v.add(stem, new THREE.Mesh(valveHeadGeo, steel));
    v.position.set(xOf(i), 2.42, z);
    engine.add(v);
    return v;
  });

  const flame = new THREE.Mesh(
    new THREE.CylinderGeometry(BORE - 0.02, BORE - 0.02, 1, 32),
    new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0, depthWrite: false }),
  );
  const spark = new THREE.PointLight(0xffa340, 0, 2.5);
  spark.position.set(xOf(i), 2.35, 0);

  engine.add(piston, rod, bigEnd, flame, spark);
  parts.push({ piston, rod, bigEnd, valves, flame, spark });
}

/* ===== Mexanika: porshen holati ===== */
const up = new THREE.Vector3(0, 1, 0);
const pinPos = new THREE.Vector3();
const wristPos = new THREE.Vector3();
const dir = new THREE.Vector3();
const TWO_PI = Math.PI * 2;
const FOUR_PI = Math.PI * 4;
const lift = (phase, from) => {
  const t = (phase - from) / Math.PI; // 0..1 ichida ochiq
  return t > 0 && t < 1 ? Math.sin(t * Math.PI) * 0.12 : 0;
};

function pose(theta) {
  crank.rotation.x = theta;
  flywheel.rotation.x = theta;
  pulley.rotation.x = theta;

  for (let i = 0; i < CYL; i++) {
    const a = theta - POWER_AT[i];
    const x = xOf(i);
    cheeks[i].rotation.x = a;

    pinPos.set(x, R * Math.cos(a), R * Math.sin(a));
    const s = R * Math.sin(a);
    const yWrist = R * Math.cos(a) + Math.sqrt(L * L - s * s);
    wristPos.set(x, yWrist, 0);

    const p = parts[i];
    p.piston.position.set(x, yWrist + 0.14, 0);
    p.bigEnd.position.copy(pinPos);
    p.rod.position.copy(pinPos).add(wristPos).multiplyScalar(0.5);
    dir.copy(wristPos).sub(pinPos).normalize();
    p.rod.quaternion.setFromUnitVectors(up, dir);

    // 4 taktli sikl: 0 yonish, 180 chiqarish, 360 so'rish, 540 siqish
    const phase = ((a % FOUR_PI) + FOUR_PI) % FOUR_PI;
    p.valves[0].position.y = 2.42 - lift(phase, Math.PI * 2); // so'rish klapani
    p.valves[1].position.y = 2.42 - lift(phase, Math.PI); // chiqarish klapani

    const top = 2.41;
    const pistonTop = yWrist + 0.37;
    const burn = phase < Math.PI ? 1 - phase / Math.PI : 0;
    p.flame.material.opacity = burn * 0.55;
    p.flame.scale.y = Math.max(top - pistonTop, 0.01);
    p.flame.position.set(x, (top + pistonTop) / 2, 0);
    p.spark.intensity = phase < 0.5 ? (1 - phase / 0.5) * 6 : 0;
  }
}

/* ===== O'lcham va animatsiya ===== */
function resize() {
  const w = box.clientWidth;
  const h = box.clientHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(box);
resize();

const RPM = 55; // ko'rinish uchun sekinlashtirilgan
let theta = 0.6;
let last = performance.now();
function frame(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (!reduceMotion.matches) theta += dt * (RPM / 60) * TWO_PI;
  controls.autoRotate = !reduceMotion.matches;
  pose(theta);
  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
