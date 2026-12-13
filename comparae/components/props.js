import * as T from "three";
import { place, texture } from "./geometry.js";

export const pi = Math.PI,
  sides = [-1, 1];
export const finish = (color, metalness = 0, roughness = 0.46) =>
  new T.MeshStandardMaterial({ color, roughness, metalness });
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
export function oval(g, m, x, y, z, w, h, d) {
  const ball = place(g, new T.SphereGeometry(1, 36, 22), m, x, y, z);
  ball.scale.set(w, h, d);
  return ball;
}
export function cylinder(g, m, x, y, z, r, h, top = r) {
  return place(g, new T.CylinderGeometry(top, r, h, 56), m, x, y, z);
}
export function disk(g, m, x, y, z, r, h) {
  const obj = cylinder(g, m, x, y, z, r, h);
  obj.rotation.x = pi / 2;
  return obj;
}
export function ring(g, m, x, y, z, r, thickness) {
  return place(g, new T.TorusGeometry(r, thickness, 14, 64), m, x, y, z);
}
export function profile(g, m, points, depth, radius) {
  const shape = new T.Shape(points.map((p) => new T.Vector2(...p)));
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelSegments: 4,
    bevelThickness: radius,
    bevelSize: radius,
    steps: 1,
  });
  return place(g, geo, m, 0, 0, -depth / 2);
}
export function print(g, draw, width, height, x, y, z, radius = 0) {
  const map = texture(512, (ctx) => {
    ctx.scale(5.12, 5.12);
    ctx.textAlign = "center";
    draw(ctx);
  });
  const shape = new T.Shape(),
    w = width / 2,
    h = height / 2,
    r = radius;
  shape.moveTo(-w + r, -h);
  shape.lineTo(w - r, -h);
  shape.quadraticCurveTo(w, -h, w, -h + r);
  shape.lineTo(w, h - r);
  shape.quadraticCurveTo(w, h, w - r, h);
  shape.lineTo(-w + r, h);
  shape.quadraticCurveTo(-w, h, -w, h - r);
  shape.lineTo(-w, -h + r);
  shape.quadraticCurveTo(-w, -h, -w + r, -h);
  const geo = new T.ShapeGeometry(shape),
    { position, uv } = geo.attributes;
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / width + 0.5, position.getY(i) / height + 0.5);
  const mesh = place(g, geo, new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), x, y, z);
  mesh.castShadow = false;
  return mesh;
}
export function bottle(g, body, cap, h, r) {
  const neck = h * 0.77;
  cylinder(g, body, 0, neck / 2, 0, r, neck);
  oval(g, body, 0, neck, 0, r, h * 0.12, r);
  cylinder(g, cap, 0, h * 0.935, 0, r * 0.52, h * 0.13);
  cylinder(g, cap, 0, h * 0.87, 0, r * 0.57, h * 0.03);
}
