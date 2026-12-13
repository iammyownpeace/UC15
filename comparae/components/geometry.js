import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export function texture(size, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d"), size);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}

// The elongated bands follow the grain, with a slight bend across the timber.
export function surface(kind) {
  const wood = kind === "wood";
  const tex = texture(256, (ctx, n) => {
    const pixels = ctx.createImageData(n, n);
    let seed = 32;
    const noise = () => (seed = (seed * 16807) % 2147483647) / 2147483647 - 0.5;
    const bands = Array.from({ length: n }, () => noise());
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const grain = x + 2.5 * Math.sin(y * 0.02454 + x * 0.046) + 0.8 * Math.sin(0.049 * y);
        const shade = wood
          ? 222 + 17 * bands[Math.round(grain + n) % n] + 8 * Math.sin(grain * 0.38) + noise() * 9
          : 217 + noise() * 43 + 9 * Math.sin((x * Math.PI) / 2) * Math.cos((y * Math.PI) / 2);
        const j = (y * n + x) * 4;
        pixels.data[j] = pixels.data[j + 1] = pixels.data[j + 2] = shade;
        pixels.data[j + 3] = 255;
      }
    ctx.putImageData(pixels, 0, 0);
  });
  if (!wood) tex.repeat.set(3, 3);
  return tex;
}
export function place(parent, shape, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(shape, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
export function block(parent, mat, size, center, radius) {
  return place(parent, new RoundedBoxGeometry(...size, 5, radius), mat, ...center);
}
export function beam(parent, mat, a, b, foot, top = foot) {
  const start = new T.Vector3(...a),
    end = new T.Vector3(...b);
  const mesh = place(parent, new T.CylinderGeometry(top, foot, start.distanceTo(end), 24), mat);
  mesh.position.lerpVectors(start, end, 0.5);
  mesh.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(start).normalize());
  return mesh;
}
export function arc(parent, mat, points, r) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
  return place(parent, new T.TubeGeometry(curve, 60, r, 12, false), mat);
}

export function contactShadows() {
  const shadowMap = texture(128, (ctx, n) => {
    const gradient = ctx.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    for (const [t, a] of [
      [0, 0.88],
      [0.32, 0.6],
      [0.63, 0.23],
      [1, 0],
    ])
      gradient.addColorStop(t, "rgba(55,34,19," + a + ")");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, n, n);
  });
  function shade(group, x, z, w, d, opacity) {
    const shadow = place(
      group,
      new T.PlaneGeometry(w, d),
      new T.MeshBasicMaterial({ map: shadowMap, opacity, transparent: true, depthWrite: false }),
      x,
      0.007,
      z,
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.castShadow = shadow.receiveShadow = false;
  }

  return shade;
}
