import * as T from "three";
import { place, block, beam, arc, surface, contactShadows } from "./geometry.js";
import { display } from "./displays.js";
import { showcases } from "../js/showcases.js";

function room(scene) {
  const grain = surface("wood"),
    weave = surface("linen");
  const timber = (color) => new T.MeshStandardMaterial({ color, map: grain, roughness: 0.48 });
  const oak = timber(0xdf9958),
    ash = timber(0xe2a469),
    walnut = timber(0xb46d46);
  const cloth = new T.MeshStandardMaterial({
    color: 0xcac2b6,
    map: weave,
    roughness: 1,
    bumpMap: weave,
    bumpScale: 0.005,
  });
  const trim = new T.MeshStandardMaterial({ color: 0xaca398, roughness: 0.88 });
  const shade = contactShadows();
  const chair = new T.Group(),
    side = new T.Group(),
    table = new T.Group();
  scene.add(chair, side, table);
  shade(chair, 0, 0, 2.48, 1.72, 0.28);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const a = [x * 0.563, 0.008, z * 0.506],
        b = [x * 0.506, 0.98, z * 0.445];
      beam(chair, oak, a, b, 0.037, 0.069);
      shade(chair, a[0], a[2], 0.35, 0.25, 0.5);
    }
  block(chair, oak, [1.23, 0.12, 1.14], [0, 0.963, 0], 0.054);
  block(chair, cloth, [1.21, 0.207, 1.12], [0, 1.108, 0.004], 0.1);
  // Bend a rounded backrest into a shallow shell and trace the seam along its front.
  const back = block(chair, cloth, [1.24, 1.07, 0.185], [0, 1.591, -0.498], 0.09);
  const pos = back.geometry.attributes.position;
  function shell(x, y, z) {
    return [x * (0.97 + 0.1 * y - 0.075 * Math.cos((y + 0.08) * 5)), y, z + 0.54 * x * x - 0.17 * y];
  }
  for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...shell(pos.getX(i), pos.getY(i), pos.getZ(i)));
  back.geometry.computeVertexNormals();
  const edging = [
    [-0.57, -0.37],
    [-0.57, 0.3],
    [-0.555, 0.44],
    [-0.5, 0.48],
    [-0.29, 0.484],
    [0, 0.484],
    [0.29, 0.484],
    [0.5, 0.48],
    [0.555, 0.44],
    [0.57, 0.3],
    [0.57, -0.37],
  ];
  arc(
    back,
    trim,
    edging.map(([x, y]) => shell(x, y, 0.086)),
    0.006,
  );
  for (const s of [-1, 1]) {
    const arm = block(chair, cloth, [0.105, 0.348, 0.81], [s * 0.571, 1.204, -0.035], 0.052);
    arm.rotation.x = 0.14;
    arc(
      chair,
      trim,
      [
        [s * 0.568, 1.41, -0.32],
        [s * 0.568, 1.389, -0.1],
        [s * 0.568, 1.34, 0.26],
        [s * 0.568, 1.31, 0.345],
        [s * 0.568, 1.205, 0.368],
      ],
      0.005,
    );
  }

  // A steam-bent spindle chair and turned side table frame the selected product.
  shade(side, 0, 0, 1.95, 1.6, 0.26);
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      beam(side, ash, [x * 0.5, 0, z * 0.456], [x * 0.462, 1.01, z * 0.404], 0.042, 0.052);
      shade(side, x * 0.5, z * 0.456, 0.28, 0.25, 0.45);
    }
  block(side, ash, [1.1, 0.122, 1.04], [0, 1, 0], 0.058);
  block(side, timber(0xc98545), [0.873, 0.055, 0.826], [0, 1.052, 0.01], 0.027);
  arc(
    side,
    ash,
    [
      [-0.465, 0.992, -0.409],
      [-0.471, 1.6, -0.48],
      [-0.458, 1.792, -0.502],
      [-0.35, 1.929, -0.515],
      [0, 1.975, -0.523],
      [0.35, 1.929, -0.515],
      [0.458, 1.792, -0.502],
      [0.471, 1.6, -0.48],
      [0.465, 0.992, -0.409],
    ],
    0.053,
  );
  block(side, ash, [0.938, 0.217, 0.081], [0, 1.65, -0.486], 0.035).rotation.x = -0.1;
  for (const s of [-1, 1]) beam(side, ash, [s * 0.49, 0.35, -0.444], [s * 0.49, 0.35, 0.444], 0.028);
  beam(side, ash, [-0.49, 0.35, 0], [0.49, 0.35, 0], 0.03);
  side.rotation.y = 0.54;

  const profile = [
    [0, 0.012],
    [0.253, 0.012],
    [0.31, 0.042],
    [0.275, 0.15],
    [0.18, 0.326],
    [0.115, 0.56],
    [0.115, 0.814],
    [0.165, 0.987],
    [0.29, 1.119],
    [0.426, 1.144],
    [0.467, 1.189],
    [0.445, 1.238],
    [0.369, 1.255],
    [0, 1.255],
  ];
  const lathe = new T.SplineCurve(profile.map(([x, y]) => new T.Vector2(x, y)));
  place(table, new T.LatheGeometry(lathe.getPoints(90), 56), walnut);
  shade(table, 0, 0, 1.88, 1.37, 0.27);
  shade(table, 0, 0, 1.03, 0.955, 0.52);
  return { main: chair, side, right: table };
}

export function mount(canvas, id, icon = false) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-4, 4, 2, -2, 0.1, 45);
  const { main, side, right } = id === "casa" ? room(scene) : display(scene, id);
  const initial = showcases[id].angle;
  const light = new T.DirectionalLight(0xfff3e0, 2.18);
  light.position.set(-3, 6, 4);
  light.castShadow = true;
  Object.assign(light.shadow.camera, { left: -5.5, right: 5.5, top: 4.2, bottom: -4.2, near: 0.1, far: 18 });
  light.shadow.camera.updateProjectionMatrix();
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.normalBias = 0.012;
  light.shadow.bias = -0.0004;
  light.shadow.radius = 4;
  const rim = new T.DirectionalLight(0xffecd8, 1.38);
  rim.position.set(1, 4, -4);
  scene.add(light, rim, new T.HemisphereLight(0xfffaff, 0xf4ddc8, 1.67));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const ground = place(
    scene,
    new T.PlaneGeometry(26, 26),
    new T.ShadowMaterial({ color: 0x49332a, opacity: 0.175 }),
  );
  ground.castShadow = false;
  ground.rotation.x = -Math.PI / 2;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  let angle = initial,
    target = angle,
    frame = 0,
    visible = true,
    scroll = 0;
  function paint() {
    frame = 0;
    if (!visible || document.hidden) return;
    const diff = target - angle;
    angle = reduce.matches || Math.abs(diff) < 0.002 ? target : angle + diff * 0.15;
    main.rotation.y = angle + scroll * 0.44;
    side.rotation.y = 0.54 - scroll * 0.25;
    renderer.render(scene, camera);
    if (angle !== target) request();
  }
  function request() {
    if (!frame && visible && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function track() {
    if (!visible || icon) return;
    const box = canvas.getBoundingClientRect();
    const next = reduce.matches
      ? 0
      : Math.max(-0.5, Math.min(0.5, (box.top + box.height / 2 - innerHeight / 2) / innerHeight));
    if (next !== scroll) {
      scroll = next;
      request();
    }
  }
  function resize() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const ratio = w / h,
      height = icon ? 2.76 : ratio < 1.32 ? 3.84 : 3.54,
      width = height * ratio;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.7, 1550 / w));
    renderer.setSize(w, h, false);
    Object.assign(camera, { left: -width / 2, right: width / 2, top: height / 2, bottom: -height / 2 });
    const center = icon ? 1.1 : 1.51;
    camera.position.set(0, center + 2.8, 12);
    camera.lookAt(0, center, 0);
    camera.updateProjectionMatrix();
    const compact = !icon && id !== "casa" && width < 5.6;
    const distance = Math.min(2.61, width * (compact ? 0.365 : 0.353));
    const scale = Math.min(0.92, width / (compact ? 8.4 : 6.2));
    main.scale.setScalar(compact ? Math.min(1, width / 5.15) : 1);
    side.position.set(-distance, 0, -0.93);
    side.scale.setScalar(scale);
    right.position.set(distance, 0, -0.82);
    right.scale.setScalar(1.05 * scale);
    if (icon) side.visible = right.visible = ground.visible = false;
    track();
    request();
  }
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    track();
    request();
  });
  observer.observe(canvas);
  window.addEventListener("scroll", track, { passive: true });
  document.addEventListener("visibilitychange", request);
  reduce.addEventListener("change", track);
  resize();
  return {
    rotate(by) {
      target += by;
      request();
    },
    reset() {
      target = initial;
      request();
    },
    dispose() {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", track);
      document.removeEventListener("visibilitychange", request);
      reduce.removeEventListener("change", track);
      observer.disconnect();
      resizeObserver.disconnect();
      const resources = new Set();
      scene.traverse((mesh) => {
        if (mesh.isMesh) {
          resources.add(mesh.geometry);
          resources.add(mesh.material);
          if (mesh.material.map) resources.add(mesh.material.map);
        }
      });
      resources.forEach((r) => r.dispose());
      light.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
