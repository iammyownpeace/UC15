import * as T from "three";
import { arc, block, beam, place, surface } from "./geometry.js";
import { group, pi, sides, finish, oval, disk, ring, print, profile, bottle } from "./props.js";

export function acessorios(main, left, right) {
  const leather = finish(0x65331f, 0, 0.68),
    gold = finish(0xfbd595, 0.47, 0.22),
    silver = finish(0xe3e3e9, 0.47, 0.24),
    dial = finish(0x172239),
    white = finish(0xf8f3ed),
    red = finish(0xf25825);
  const body = group(main, 0, 1.163, 0);
  body.rotation.x = -0.187;
  const points = [];
  for (let i = 0; i <= 36; i++) {
    const a = (2 * pi * i) / 36;
    points.push([0, 1.098 * Math.cos(a), 0.625 * Math.sin(a) - 0.517]);
  }
  const band = points.map(([x, y, z]) => new T.Vector3(x, y, z));
  const strap = place(body, new T.TubeGeometry(new T.CatmullRomCurve3(band), 96, 0.05, 12, true), leather);
  strap.scale.x = 6;
  for (const s of sides) {
    arc(
      body,
      gold,
      points.map(([, y, z]) => [s * 0.239, y * 1.036, z * 1.05 + 0.026]),
      0.007,
    );
    for (const t of sides) block(body, silver, [0.092, 0.28, 0.205], [t * 0.309, s * 0.599, 0.069], 0.042);
    beam(body, gold, [-0.326, s * 0.715, 0.021], [0.326, s * 0.715, 0.021], 0.048);
  }
  disk(body, silver, 0, 0, 0.133, 0.712, 0.241);
  disk(body, dial, 0, 0, 0.26, 0.636, 0.045);
  ring(body, gold, 0, 0, 0.256, 0.662, 0.047);
  beam(body, gold, [0.7, 0, 0.129], [0.793, 0, 0.129], 0.095);
  for (let i = 0; i < 60; i++) {
    const a = (i * pi) / 30,
      major = i % 5 === 0,
      r = major ? 0.531 : 0.581;
    const mark = place(
      body,
      new T.BoxGeometry(major ? 0.037 : 0.011, major ? 0.12 : 0.039, 0.017),
      major ? gold : white,
      Math.sin(a) * r,
      Math.cos(a) * r,
      0.293,
    );
    mark.rotation.z = -a;
  }
  for (const [angle, h, w, m, z] of [
    [-1.04, 0.368, 0.049, gold, 0.32],
    [0.97, 0.534, 0.031, white, 0.347],
    [2.856, 0.58, 0.012, red, 0.367],
  ]) {
    const hand = group(body, 0, 0, z);
    hand.rotation.z = -angle;
    block(hand, m, [w, h + 0.112, 0.021], [0, h / 2 - 0.056, 0], 0.009);
  }
  disk(body, gold, 0, 0, 0.388, 0.052, 0.036);
  block(left, leather, [1.44, 0.966, 0.244], [0, 0.496, 0], 0.101);
  block(left, finish(0x9d5838), [1.408, 0.911, 0.102], [0, 0.5, 0.093], 0.05);
  block(left, leather, [0.6, 0.29, 0.084], [0.429, 0.48, 0.154], 0.04);
  disk(left, gold, 0.241, 0.48, 0.205, 0.066, 0.023);
  right.position.y = 0.353;
  right.rotation.x = -0.12;
  for (const s of sides) {
    disk(right, dial, s * 0.428, 0, 0, 0.338, 0.08);
    ring(right, gold, s * 0.428, 0, 0.027, 0.34, 0.026);
    arc(
      right,
      gold,
      [
        [s * 0.756, 0.116, 0],
        [s * 0.791, 0.108, -0.21],
        [s * 0.698, 0.162, -1.14],
        [s * 0.684, -0.047, -1.415],
      ],
      0.026,
    );
  }
  arc(
    right,
    gold,
    [
      [-0.114, 0.036, 0],
      [0, 0.096, 0],
      [0.114, 0.036, 0],
    ],
    0.027,
  );
}

export function roupas(main, left, right) {
  const weave = surface("linen");
  const cotton = (color) =>
    new T.MeshStandardMaterial({ color, map: weave, bumpMap: weave, bumpScale: 0.005, roughness: 0.92 });
  const black = cotton(0x292831),
    seam = cotton(0x15151b),
    cream = cotton(0xf9efe3),
    pink = cotton(0xf87888);
  const half = [
    [0, 1.819],
    [0.113, 1.837],
    [0.218, 1.914],
    [0.262, 2.019],
    [0.633, 1.9],
    [0.82, 1.773],
    [1.068, 1.322],
    [0.714, 1.147],
    [0.589, 1.386],
    [0.536, 0.721],
    [0.607, 0.13],
    [0.449, 0.097],
    [0.224, 0.081],
  ];
  const outline = [
    ...half,
    ...half
      .slice(1)
      .reverse()
      .map(([x, y]) => [-x, y]),
  ];
  const tee = profile(main, black, outline, 0.135, 0.035);
  // Shape the drape of the sleeves and give the jersey soft vertical folds.
  const verts = tee.geometry.attributes.position;
  for (let i = 0; i < verts.count; i++) {
    const x = verts.getX(i),
      y = verts.getY(i);
    verts.setZ(i, verts.getZ(i) + 0.033 * Math.sin(x * 16 + y) + 0.035 * Math.cos(x * 12) - x * x * 0.083);
  }
  tee.geometry.computeVertexNormals();
  for (const s of sides) {
    arc(
      main,
      seam,
      [
        [s * 0.257, 2.023, 0],
        [s * 0.199, 1.905, 0.067],
        [s * 0.117, 1.849, 0.118],
        [0, 1.83, 0.141],
      ],
      0.044,
    );
    arc(
      main,
      seam,
      [
        [s * 0.726, 1.186, 0.037],
        [s * 0.883, 1.259, 0.065],
        [s * 1.055, 1.352, -0.017],
      ],
      0.012,
    );
  }
  arc(
    main,
    black,
    [
      [-0.26, 2.017, 0],
      [0, 1.966, -0.096],
      [0.26, 2.017, 0],
    ],
    0.041,
  );
  const wood = finish(0xd69563);
  arc(
    main,
    wood,
    [
      [-0.619, 1.903, -0.077],
      [0, 2.04, -0.092],
      [0.619, 1.903, -0.077],
    ],
    0.035,
  );
  arc(
    main,
    finish(0xe4c197, 0.42),
    [
      [0, 2.065, -0.094],
      [0, 2.136, -0.094],
      [0.109, 2.245, -0.094],
      [0.072, 2.36, -0.094],
      [-0.059, 2.36, -0.094],
      [-0.107, 2.291, -0.094],
    ],
    0.018,
  );
  for (const [i, m] of [cream, black, pink, cream].entries()) {
    const stack = group(left, 0, 0.121 + i * 0.241, 0);
    stack.rotation.y = Math.sin(i) * 0.128;
    block(stack, m, [1.365, 0.25, 1.053], [0, 0, 0], 0.119);
    block(stack, m, [1.31, 0.145, 0.966], [0, 0.076, 0], 0.071);
    ring(stack, m, 0, 0.157, -0.257, 0.208, 0.041).rotation.x = pi / 2;
  }
  const bag = finish(0xc44d64);
  block(right, bag, [1.156, 1.244, 0.557], [0, 0.629, 0], 0.023);
  block(right, seam, [1.082, 0.018, 0.497], [0, 1.246, 0], 0.009);
  for (const s of sides)
    arc(
      right,
      bag,
      [
        [-0.29, 1.239, s * 0.197],
        [-0.228, 1.639, s * 0.183],
        [0, 1.735, s * 0.164],
        [0.228, 1.639, s * 0.183],
        [0.29, 1.239, s * 0.197],
      ],
      0.027,
    );
}

// Each cross section defines the sole's curve, upper height and half-width.
function shoeLayer(g, mat, sections, power) {
  const points = [],
    indices = [],
    count = 36;
  const pow = (x) => Math.sign(x) * Math.abs(x) ** power;
  for (const [i, [x, bottom, top, width]] of sections.entries()) {
    for (let j = 0; j < count; j++) {
      const a = (2 * pi * j) / count;
      points.push(x, (bottom + top) / 2 + (pow(Math.sin(a)) * (top - bottom)) / 2, width * pow(Math.cos(a)));
      if (!i) continue;
      const n = i * count + j,
        k = i * count + ((j + 1) % count);
      indices.push(n - count, n, k, k, k - count, n - count);
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  place(g, geo, mat);
}
export function calcados(main, left, right) {
  const foam = finish(0xfdfaf0),
    rubber = finish(0x161d2b),
    royal = finish(0x365ef4),
    woven = finish(0xabb3c2);
  woven.map = surface("linen");
  const shoe = group(main, 0, 0.805, 0);
  shoe.rotation.z = -0.25;
  shoe.rotation.x = 0.087;
  const sections = [
    [-1.28, -0.246, -0.242, 0],
    [-1.204, -0.382, -0.046, 0.267],
    [-1, -0.424, 0.05, 0.356],
    [-0.77, -0.418, 0.04, 0.379],
    [-0.565, -0.407, 0.009, 0.371],
    [-0.285, -0.367, 0.157, 0.329],
    [0.034, -0.341, 0.406, 0.332],
    [0.39, -0.34, 0.256, 0.399],
    [0.795, -0.329, 0.138, 0.416],
    [1.065, -0.287, 0.028, 0.328],
    [1.207, -0.221, -0.068, 0.184],
    [1.256, -0.135, -0.128, 0],
  ];
  shoeLayer(shoe, woven, sections, 0.74);
  const base = sections.map(([x, y, , w]) => [x, y - 0.21, y + 0.064, w * 1.089]);
  shoeLayer(shoe, foam, base, 0.47);
  shoeLayer(
    shoe,
    rubber,
    base.map(([x, y, , w]) => [x, y - 0.052, y + 0.033, w]),
    0.51,
  );
  oval(shoe, rubber, -0.753, 0.041, 0, 0.338, 0.084, 0.253);
  arc(
    shoe,
    royal,
    [
      [-1.21, -0.054, -0.193],
      [-1.26, 0.037, 0],
      [-1.21, -0.054, 0.193],
    ],
    0.044,
  );
  for (const s of sides) {
    for (let i = 0; i < 3; i++)
      block(shoe, rubber, [0.117, 0.491, 0.047], [-0.492 + 0.226 * i, -0.092, s * 0.342], 0.017).rotation.z =
        -0.485;
    arc(
      shoe,
      royal,
      [
        [-1.166, -0.281, s * 0.313],
        [-0.921, -0.297, s * 0.369],
        [-0.519, -0.287, s * 0.344],
      ],
      0.048,
    );
  }
  for (let i = 0; i < 5; i++) {
    const x = -0.082 + i * 0.124,
      y = 0.416 - i * 0.047;
    arc(
      shoe,
      foam,
      [
        [x, y - 0.168, -0.302],
        [x + 0.036, y - 0.029, -0.148],
        [x + 0.054, y, 0],
        [x + 0.083, y - 0.029, 0.148],
        [x + 0.121, y - 0.168, 0.302],
      ],
      0.028,
    );
  }
  block(left, royal, [1.546, 0.741, 1.025], [0, 0.378, 0], 0.033);
  block(left, royal, [1.603, 0.176, 1.091], [0, 0.758, 0], 0.027);
  disk(left, rubber, 0, 0.557, 0.515, 0.083, 0.02);
  bottle(right, royal, rubber, 1.495, 0.345);
  for (let i = 0; i < 3; i++) block(right, foam, [0.335, 0.042, 0.021], [0, 0.475 + i * 0.12, 0.345], 0.01);
}

export function beleza(main, left, right) {
  const glass = finish(0x7d1b27, 0.22, 0.193),
    gold = finish(0xffd89d, 0.52, 0.225),
    black = finish(0x201522, 0.3, 0.23),
    wine = finish(0x430e20, 0.07, 0.28);
  block(main, wine, [1.246, 1.435, 0.655], [0, 0.733, 0], 0.157);
  block(main, glass, [1.236, 1.19, 0.686], [0, 0.74, 0], 0.086);
  for (const s of sides) block(main, wine, [0.108, 1.275, 0.683], [s * 0.55, 0.743, 0], 0.053);
  for (const [y, r, h, m] of [
    [1.468, 0.277, 0.159, black],
    [1.547, 0.287, 0.087, gold],
    [1.874, 0.345, 0.581, black],
    [1.639, 0.35, 0.031, gold],
  ])
    beam(main, m, [0, y - h / 2, 0], [0, y + h / 2, 0], r);
  print(
    main,
    (ctx) => {
      ctx.fillStyle = "#ffdfac";
      ctx.font = "24px Georgia";
      ctx.fillText("Malbec", 50, 49);
      ctx.font = "8px Arial";
      ctx.fillText("100 ml", 50, 89);
    },
    0.986,
    0.918,
    0,
    0.73,
    0.347,
  );
  const cream = finish(0xffebd4),
    coral = finish(0xea8d78);
  bottle(left, coral, gold, 1.756, 0.389);
  beam(left, black, [0, 1.71, 0], [0, 1.944, 0], 0.078);
  block(left, black, [0.495, 0.081, 0.176], [-0.108, 1.934, 0], 0.04);
  beam(right, cream, [0, 0.012, 0], [0, 0.586, 0], 0.535);
  beam(right, gold, [0, 0.567, 0], [0, 0.631, 0], 0.545);
  beam(right, wine, [0, 0.642, 0], [0, 0.831, 0], 0.548);
}
