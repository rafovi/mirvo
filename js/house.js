/* MIRVO — 3D-дом на первом экране (Three.js).
   Светлый «архитектурный макет» из простых фигур. Экран прилипает,
   по прокрутке: фундамент → леса и кран → стены → окна → крыша →
   леса и кран убираются. Рисуем только пока первый экран виден. */
import * as THREE from 'https://unpkg.com/three@0.170.0/build/three.module.min.js';

const d = document, root = d.documentElement;
const track = d.querySelector('.hero__track'), cv = d.querySelector('.house');
if (track && cv) init();

function init() {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mouse = matchMedia('(hover: hover)').matches;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { cv.style.display = 'none'; return; }
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mouse ? 1.5 : 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.5, 300);

  /* ---------- Свет ---------- */
  scene.add(new THREE.HemisphereLight(0xfffaf0, 0xcfc3ad, 1.9));
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.position.set(14, 26, 16);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 80 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  /* ---------- Материалы ---------- */
  const std = (color, o) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.92, metalness: 0 }, o || {}));
  const M = {
    concrete: std(0xcbc2b2),
    wall: std(0xfbf8f2),
    clad: std(0xe3d8c4),
    slab: std(0xeee7da),
    roof: std(0x34302b, { roughness: 0.8 }),
    glass: std(0x2c3036, { roughness: 0.22, metalness: 0.35 }),
    sill: std(0xd8cfbf),
    accent: std(0xd9541e, { roughness: 0.6, transparent: true }),
    plank: std(0xcdb48c, { transparent: true }),
    tree: std(0xf7f3ec, { flatShading: true }),
    trunk: std(0xbfb3a0),
    path: std(0xddd3c2)
  };
  const lineMat = (op) => new THREE.LineBasicMaterial({ color: 0x111111, transparent: true, opacity: op });
  const EDGE = lineMat(0.2), EDGE_W = lineMat(0.55);

  /* Коробка с низом в точке y (удобно «выращивать» по высоте) */
  function box(w, h, dp, mat, x, y, z, edge) {
    const g = new THREE.BoxGeometry(w, h, dp); g.translate(0, h / 2, 0);
    const m = new THREE.Mesh(g, mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    if (edge) m.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 30), edge));
    return m;
  }

  const world = new THREE.Group();
  scene.add(world);

  /* ---------- Земля: невидимая, только мягкие тени (фон — светлый экран) ---------- */
  const ground = new THREE.Mesh(new THREE.CircleGeometry(40, 48), new THREE.ShadowMaterial({ color: 0x5a4a32, opacity: 0.2, depthWrite: false }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  world.add(ground);
  /* Разметка участка */
  const plot = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-8, 0.02, -6.5), new THREE.Vector3(8.5, 0.02, -6.5), new THREE.Vector3(8.5, 0.02, 7), new THREE.Vector3(-8, 0.02, 7)
  ]), lineMat(0.25));
  world.add(plot);

  /* ---------- Дом ---------- */
  const house = new THREE.Group(); world.add(house);
  const found = box(11, 0.6, 8, M.concrete, 0, 0, 0, EDGE); house.add(found);
  const floor1 = box(10.4, 3.2, 7.4, M.wall, 0, 0.6, 0, EDGE); house.add(floor1);
  const slab = box(10.8, 0.3, 7.8, M.slab, 0, 3.8, 0, EDGE); house.add(slab);
  const floor2 = box(6.4, 3, 7.4, M.clad, -2, 4.1, 0, EDGE); house.add(floor2);

  /* Двускатная крыша над вторым этажом + труба */
  const rs = new THREE.Shape(); rs.moveTo(-3.7, 0); rs.lineTo(3.7, 0); rs.lineTo(0, 2.3); rs.closePath();
  const rg = new THREE.ExtrudeGeometry(rs, { depth: 8.2, bevelEnabled: false }); rg.translate(0, 0, -4.1);
  const roof = new THREE.Group(); roof.position.set(-2, 7.1, 0);
  const roofMesh = new THREE.Mesh(rg, M.roof); roofMesh.castShadow = true; roofMesh.receiveShadow = true;
  roofMesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(rg, 30), lineMat(0.35)));
  roof.add(roofMesh);
  roof.add(box(0.7, 2, 0.7, M.concrete, -1.3, 0.4, -1.8, EDGE));
  house.add(roof);

  /* Окна: тёмное стекло + подоконник. face: 'z' — фасад/зад, 'x' — бока */
  const windows = [];
  function win(face, sign, along, y, w, h, base) {
    const g = new THREE.Group();
    const depth = 0.16;
    const gl = face === 'z' ? box(w, h, depth, M.glass, 0, 0, 0, EDGE_W) : box(depth, h, w, M.glass, 0, 0, 0, EDGE_W);
    const sl = face === 'z' ? box(w + 0.24, 0.1, 0.34, M.sill, 0, -0.1, sign * 0.1) : box(0.34, 0.1, w + 0.24, M.sill, sign * 0.1, -0.1, 0);
    g.add(gl, sl);
    if (face === 'z') g.position.set(along, y, sign * (base + 0.02)); else g.position.set(sign * (base + 0.02), y, along);
    house.add(g); windows.push(g);
  }
  const F1 = 0.6, F2 = 4.1;
  win('z', 1, -2.4, F1 + 0.7, 3.4, 2.1, 3.7);   // панорамное окно
  win('z', 1, 0.9, F1 + 0.7, 1.4, 2.1, 3.7);
  win('z', 1, 3.6, F1, 1.2, 2.5, 3.7);           // дверь
  win('z', 1, -3.4, F2 + 0.8, 1.8, 1.7, 3.7);
  win('z', 1, -0.6, F2 + 0.8, 1.3, 1.7, 3.7);
  win('x', 1, -1.6, F1 + 0.8, 2.2, 1.7, 5.2);
  win('x', 1, 1.8, F1 + 0.8, 1.3, 1.7, 5.2);
  win('x', 1, 0, F2 + 0.8, 2.4, 1.7, 1.2);       // выход на террасу
  win('x', -1, 0.2, F1 + 0.8, 2.4, 1.7, 5.2);
  win('x', -1, 1.2, F2 + 0.9, 1.5, 1.5, 5.2);
  win('z', -1, -2, F1 + 0.8, 2.2, 1.7, 3.7);
  win('z', -1, 2.6, F1 + 0.8, 1.6, 1.7, 3.7);
  win('z', -1, -2, F2 + 0.8, 2, 1.6, 3.7);
  /* Стеклянное ограждение террасы */
  const railMat = new THREE.MeshStandardMaterial({ color: 0xdfe6e8, transparent: true, opacity: 0.35, roughness: 0.1 });
  const rail = new THREE.Group();
  rail.add(box(4.2, 0.9, 0.06, railMat, 3.05, 4.1, 3.85, EDGE_W), box(0.06, 0.9, 7.7, railMat, 5.35, 4.1, 0, EDGE_W));
  house.add(rail); windows.push(rail);

  /* ---------- Строительные леса (оранжевые) ---------- */
  const scaf = new THREE.Group(); world.add(scaf);
  const poles = [], SX = 6.1, SZ = 4.6, SH = 7.6;
  for (let x = -SX; x <= SX + 0.01; x += SX / 3) { poles.push(box(0.1, SH, 0.1, M.accent, x, 0, SZ), box(0.1, SH, 0.1, M.accent, x, 0, -SZ)); }
  for (let z = -SZ + SZ / 2; z < SZ - 0.01; z += SZ / 2) { poles.push(box(0.1, SH, 0.1, M.accent, SX, 0, z), box(0.1, SH, 0.1, M.accent, -SX, 0, z)); }
  poles.forEach((p) => scaf.add(p));
  const levels = [];
  [1.9, 3.8, 5.7, 7.5].forEach((y, i) => {
    const lv = new THREE.Group(); lv.position.y = y;
    lv.add(box(SX * 2, 0.08, 0.08, M.accent, 0, 0, SZ), box(SX * 2, 0.08, 0.08, M.accent, 0, 0, -SZ),
      box(0.08, 0.08, SZ * 2, M.accent, SX, 0, 0), box(0.08, 0.08, SZ * 2, M.accent, -SX, 0, 0));
    if (i < 3) lv.add(box(SX * 2, 0.06, 0.55, M.plank, 0, -0.06, SZ - 0.3), box(0.55, 0.06, SZ * 2, M.plank, SX - 0.3, -0.06, 0));
    scaf.add(lv); levels.push(lv);
  });
  /* диагональные связи на фасаде */
  for (let i = 0; i < 3; i++) {
    const br = box(0.07, Math.hypot(SX * 2 / 3, 1.9), 0.07, M.accent, -SX + (SX * 2 / 3) * i, 0, SZ + 0.05);
    br.rotation.z = -Math.atan2(SX * 2 / 3, 1.9); levels[0].parent.add(br); poles.push(br);
  }

  /* ---------- Башенный кран ---------- */
  function lattice(rx, ry) {
    const c = d.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'); g.strokeStyle = '#fff';
    g.lineWidth = 7; g.strokeRect(3.5, 3.5, 57, 57);
    g.lineWidth = 5; g.beginPath(); g.moveTo(2, 62); g.lineTo(62, 2); g.stroke();
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace;
    return std(0xd9541e, { map: t, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  }
  const crane = new THREE.Group(); crane.position.set(-8.8, 0, -5.6); world.add(crane);
  const MH = 12.5;
  crane.add(box(2.2, 0.7, 2.2, M.concrete, 0, 0, 0, EDGE));
  const mast = box(0.9, MH, 0.9, lattice(1, MH / 0.9), 0, 0.7, 0); crane.add(mast);
  const top = new THREE.Group(); top.position.y = 0.7 + MH; crane.add(top);
  const slew = new THREE.Group(); top.add(slew);
  slew.add(box(1.3, 1.1, 1.3, std(0xf2ede4), 0.9, 0, 0.9, EDGE));          // кабина
  const jib = box(15, 0.75, 0.75, lattice(15 / 0.75, 1), 0, 1.1, 0); jib.geometry.translate(7.5, 0, 0); slew.add(jib);
  const cjib = box(5, 0.6, 0.75, lattice(5 / 0.6, 1), 0, 1.15, 0); cjib.geometry.translate(-2.5, 0, 0); slew.add(cjib);
  slew.add(box(1.4, 1.2, 1.1, M.concrete, -4.2, 0.2, 0, EDGE));            // противовес
  const apex = new THREE.Mesh(new THREE.ConeGeometry(0.7, 3, 4), lattice(2, 4)); apex.position.y = 3.4; apex.rotation.y = Math.PI / 4; slew.add(apex);
  const ties = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 4.9, 0), new THREE.Vector3(11, 1.85, 0), new THREE.Vector3(0, 4.9, 0), new THREE.Vector3(-4.8, 1.7, 0)
  ]), lineMat(0.6)); slew.add(ties);
  const trolley = new THREE.Group(); trolley.position.set(9, 1.05, 0); slew.add(trolley);
  trolley.add(box(0.6, 0.25, 0.9, M.concrete, 0, -0.2, 0));
  const cableGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, -1, 0)]);
  const cable = new THREE.Line(cableGeo, lineMat(0.7)); trolley.add(cable);
  const hook = new THREE.Group(); trolley.add(hook);
  hook.add(box(0.35, 0.35, 0.35, M.roof, 0, 0, 0));
  const load = box(1.6, 0.8, 1.2, M.plank, 0, -1.25, 0, EDGE); hook.add(load);
  load.add(box(1.7, 0.12, 1.3, M.concrete, 0, -0.12, 0));

  /* ---------- Деревья-«макеты» и дорожка ---------- */
  const extras = [];
  function tree(x, z, s) {
    const t = new THREE.Group(); t.position.set(x, 0, z);
    t.add(box(0.22, 1.2, 0.22, M.trunk, 0, 0, 0));
    const c = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), M.tree); c.position.y = 2.1; c.castShadow = true; c.receiveShadow = true;
    c.add(new THREE.LineSegments(new THREE.EdgesGeometry(c.geometry), EDGE));
    t.add(c); t.userData.s = s; world.add(t); extras.push(t);
  }
  tree(7.6, 5.2, 1); tree(8.6, -1.5, 0.8); tree(-7.2, 5.6, 0.9); tree(6.5, -5.2, 0.7);
  const path = box(1.6, 0.04, 2.6, M.path, 3.6, 0, 5.4, EDGE); world.add(path); path.userData.s = 1; extras.push(path);

  /* ---------- Прогресс → сцена ---------- */
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const seg = (q, a, b) => clamp((q - a) / (b - a));
  const out3 = (t) => 1 - Math.pow(1 - t, 3);
  const back = (t) => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const grow = (m, k) => { m.visible = k > 0.001; m.scale.y = Math.max(0.001, k); };
  const pop = (m, k, s) => { m.visible = k > 0.001; m.scale.setScalar(Math.max(0.001, k) * (s || 1)); };

  const PH = [0, 0.14, 0.3, 0.55, 0.66, 0.8];   // начало каждого из 6 этапов
  function apply(q, t) {
    /* 1. Фундамент */
    grow(found, out3(seg(q, 0.0, 0.1)));
    plot.material.opacity = 0.25 * (1 - seg(q, 0.85, 1));
    /* 2. Леса растут столбами, ярусы появляются по очереди; кран выдвигается */
    const sIn = seg(q, 0.13, 0.3), sOut = out3(seg(q, 0.8, 0.9));
    poles.forEach((p, i) => grow(p, out3(clamp(sIn * 1.6 - (i % 7) * 0.08))));
    levels.forEach((lv, i) => pop(lv, out3(seg(sIn, 0.3 + i * 0.15, 0.55 + i * 0.15)), 1));
    scaf.position.y = -sOut * 2; M.accent.opacity = M.plank.opacity = 1 - sOut;
    scaf.visible = sOut < 0.999;
    const cIn = out3(seg(q, 0.15, 0.3)), cOut = out3(seg(q, 0.82, 0.94));
    const ext = cIn * (1 - cOut);
    crane.visible = ext > 0.01;
    mast.scale.y = Math.max(0.001, ext); top.position.y = 0.7 + MH * ext;
    slew.scale.setScalar(Math.max(0.001, out3(seg(q, 0.22, 0.3)) * (1 - cOut)));
    /* стрела медленно поворачивается, груз качается — кран «работает» */
    slew.rotation.y = -0.25 + Math.sin(t * 0.25) * 0.35 + q * 0.8;
    trolley.position.x = 7.5 + Math.sin(t * 0.33) * 2;
    const drop = 3 + Math.sin(t * 0.5) * 1.6;
    hook.position.y = -drop; cable.scale.y = drop;
    /* 3. Стены: первый этаж → перекрытие → второй этаж */
    grow(floor1, out3(seg(q, 0.3, 0.42)));
    pop(slab, out3(seg(q, 0.41, 0.46)), 1); slab.scale.set(1, Math.max(0.001, out3(seg(q, 0.41, 0.46))), 1);
    grow(floor2, out3(seg(q, 0.45, 0.55)));
    /* 4. Окна — по очереди «выщёлкиваются» */
    windows.forEach((w, i) => pop(w, back(seg(q, 0.55 + i * 0.008, 0.6 + i * 0.008))));
    /* 5. Крыша опускается сверху */
    const r = out3(seg(q, 0.66, 0.79));
    roof.visible = r > 0.001; roof.position.y = 7.1 + (1 - r) * 5; roof.scale.setScalar(0.9 + 0.1 * r);
    M.roof.opacity = r; M.roof.transparent = r < 1;
    /* 6. Готово: деревья и дорожка */
    extras.forEach((e, i) => pop(e, back(seg(q, 0.86 + i * 0.02, 0.94 + i * 0.02)), e.userData.s));
    if (path.visible) path.scale.y = 1;
  }

  /* ---------- Камера: дом целиком в кадре при любой форме экрана ---------- */
  const look = new THREE.Vector3(-0.8, 4.6, 0);
  const dir = new THREE.Vector3(1, 0.62, 1.25).normalize();
  let zoom = 0;   // 0 — в кадре кран и леса, 1 — только готовый дом (ближе)
  function fit() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    place();
  }
  function place() {
    cam.aspect = cv.clientWidth / cv.clientHeight;
    look.set(-0.8 + zoom * 0.6, 4.6 - zoom * 1.2, 0);
    const R = 12.5 - zoom * 3, half = THREE.MathUtils.degToRad(cam.fov / 2);
    const hHalf = Math.atan(Math.tan(half) * Math.min(cam.aspect, 1.25));
    const dist = R / Math.sin(Math.min(half, hHalf));
    cam.position.copy(look).addScaledVector(dir, dist);
    cam.lookAt(look);
    cam.updateProjectionMatrix();
  }
  fit();
  if ('ResizeObserver' in window) new ResizeObserver(() => { fit(); if (!running) draw(); }).observe(cv);

  /* ---------- Подписи этапов под домом ---------- */
  const ui = d.querySelector('.build');
  const uNum = ui && ui.querySelector('.build__num b'), uBar = ui && ui.querySelector('.build__bar i');
  const uNames = ui ? [...ui.querySelectorAll('.build__names span')] : [];
  let uiPhase = -1;
  function updUI(q) {
    if (!ui) return;
    let ph = 0; PH.forEach((v, i) => { if (q >= v) ph = i; });
    if (q >= 0.97) ph = 5;
    if (ph !== uiPhase) {
      uiPhase = ph;
      if (uNum) uNum.textContent = '0' + (ph + 1);
      uNames.forEach((s, i) => { s.classList.toggle('is-active', i === ph); s.classList.toggle('is-past', i < ph); });
    }
    if (uBar) uBar.style.transform = 'scaleX(' + q.toFixed(4) + ')';
    ui.classList.toggle('is-going', q > 0.16);
  }

  /* ---------- Цикл ---------- */
  let cur = 0, intro = 0, introT0 = null, running = false, visible = true;
  const t0 = performance.now();
  function target() {
    const r = track.getBoundingClientRect();
    const sticky = track.firstElementChild.offsetHeight;
    const total = r.height - sticky;
    const p = total > 0 ? clamp(-r.top / total) : 1;
    return Math.max(clamp(p / 0.9), intro);   // дом готов чуть раньше, чем экран «отлипнет»
  }
  function draw(now) {
    const t = ((now || performance.now()) - t0) / 1000;
    world.rotation.y = -0.38 + Math.sin(t * 0.12) * 0.2 + cur * 0.55;   // медленный поворот
    const z = out3(seg(cur, 0.84, 1));
    if (z !== zoom) { zoom = z; place(); }
    apply(cur, t);
    updUI(cur);
    renderer.render(scene, cam);
  }
  let last = performance.now();
  function frame(now) {
    if (!visible || d.hidden) { running = false; return; }
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    /* небольшая «интро»-стройка фундамента после заставки */
    if (!root.classList.contains('is-loading')) {
      if (introT0 === null) introT0 = now;
      intro = 0.12 * out3(clamp((now - introT0 - 300) / 1800));
    }
    const tg = target();
    cur += (tg - cur) * Math.min(1, dt * 5);
    if (Math.abs(tg - cur) < 0.0005) cur = tg;
    draw(now);
    requestAnimationFrame(frame);
  }
  function start() { if (!running && visible && !d.hidden) { running = true; last = performance.now(); requestAnimationFrame(frame); } }

  /* Прогрев: один раз рисуем готовый дом (пока видна заставка), чтобы
     видеокарта заранее подготовила все материалы — иначе рывок при первом
     появлении лесов, окон и крыши */
  apply(0.79, 0); renderer.compile(scene, cam); renderer.render(scene, cam);
  apply(1, 0); renderer.compile(scene, cam); renderer.render(scene, cam);
  apply(0, 0);

  if (reduce) {
    cur = 1; draw();
    addEventListener('resize', () => draw());
    return;
  }
  new IntersectionObserver((es) => { visible = es[0].isIntersecting; start(); }).observe(track);
  d.addEventListener('visibilitychange', start);
  start();
}
