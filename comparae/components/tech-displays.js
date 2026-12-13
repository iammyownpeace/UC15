import * as T from "three";
import { arc, block, beam, place } from "./geometry.js";
import { group, pi, sides, finish, oval, cylinder, disk, ring, print, profile } from "./props.js";

function wallpaper(palette, clock) {
  return (ctx) => {
    const grad = ctx.createLinearGradient(8, 0, 88, 87);
    palette.forEach((c, i) => grad.addColorStop(i / (palette.length - 1), c));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 100, 100);
    for (let i = 0; i < 4; i++) {
      const x = i % 2 === 0 ? 25 : 80,
        y = 44 + 24 * i;
      const shade = ctx.createRadialGradient(x, y, 2, x, y, 56);
      shade.addColorStop(0, palette[(i + 1) % 3]);
      shade.addColorStop(0.94, palette[(i + 2) % 3]);
      shade.addColorStop(1, "#ffffffaa");
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.arc(x, y, 56, 0, 2 * pi);
      ctx.fill();
    }
    if (clock) {
      ctx.fillStyle = "#fff";
      ctx.scale(1, 0.54);
      ctx.font = "bold 27px Arial";
      ctx.fillText("09:41", 50, 49);
    }
  };
}

export function celulares(main, left, right) {
  const black = finish(0x080916, 0.25, 0.23),
    silver = finish(0xd5dafa, 0.45, 0.2);
  function phone(g, metal, palette) {
    block(g, metal, [1.13, 2.29, 0.14], [0, 1.15, 0], 0.068);
    block(g, black, [1.106, 2.265, 0.072], [0, 1.15, 0.047], 0.036);
    print(g, wallpaper(palette, true), 1.05, 2.21, 0, 1.15, 0.085, 0.12);
    block(g, black, [0.34, 0.081, 0.028], [0, 2.154, 0.089], 0.014);
    block(g, metal, [0.035, 0.28, 0.07], [0.567, 1.46, 0], 0.014);
    for (const y of [1.43, 1.7]) block(g, metal, [0.035, 0.213, 0.07], [-0.567, y, 0], 0.012);
    const back = group(g);
    back.rotation.y = pi;
    block(back, metal, [0.415, 0.79, 0.12], [-0.292, 1.828, 0.088], 0.06);
    const glass = finish(0x162456, 0.25, 0.15),
      glint = finish(0x92caff, 0.2, 0.13);
    for (const y of [1.655, 2.005]) {
      disk(back, metal, -0.292, y, 0.148, 0.172, 0.07);
      disk(back, black, -0.292, y, 0.187, 0.147, 0.025);
      ring(back, glass, -0.292, y, 0.204, 0.077, 0.017);
      disk(back, glass, -0.292, y, 0.202, 0.045, 0.01);
      disk(back, glint, -0.314, y + 0.026, 0.21, 0.014, 0.007);
    }
    disk(back, silver, 0.051, 1.827, 0.073, 0.067, 0.016);
    disk(back, black, 0.051, 1.707, 0.073, 0.014, 0.015);
  }
  const cool = ["#121c64", "#8ea3ff", "#1645ec"];
  phone(main, finish(0x526bec, 0.28, 0.33), cool);
  main.rotation.y = pi;
  phone(left, silver, ["#053e47", "#72e5cc", "#0a7879"]);
  phone(right, finish(0xe5b0cb, 0.25), ["#572571", "#ffbda3", "#ec5984"]);
  left.scale.setScalar(0.83);
  right.scale.setScalar(0.75);
}

export function eletronicos(main, left, right) {
  const shell = finish(0x282832, 0.18, 0.33),
    foam = finish(0x171720, 0, 0.91),
    metal = finish(0x999aa5, 0.68, 0.2);
  const headband = [];
  for (let i = 0; i <= 18; i++) {
    const a = (pi * i) / 18;
    headband.push([-0.925 * Math.cos(a), 1.29 + 0.974 * Math.sin(a), 0]);
  }
  for (let i = -2; i <= 2; i++)
    arc(
      main,
      shell,
      headband.map(([x, y]) => [x, y, i * 0.065]),
      0.065,
    );
  arc(
    main,
    foam,
    headband.slice(3, 16).map(([x, y]) => [x * 0.93, y * 0.94, 0]),
    0.145,
  );
  for (const s of sides) {
    const cup = group(main, s * 0.77, 0.656, 0);
    cup.rotation.z = -s * 0.19;
    block(cup, shell, [0.19, 0.52, 0.296], [s * 0.03, 0.54, 0], 0.082);
    block(cup, metal, [0.174, 0.043, 0.287], [s * 0.03, 0.646, 0], 0.021);
    const axis = group(cup);
    axis.rotation.y = (s * pi) / 2;
    axis.scale.y = 1.16;
    disk(axis, foam, 0, 0, -0.18, 0.355, 0.2);
    ring(axis, foam, 0, 0, -0.237, 0.328, 0.133);
    disk(axis, shell, 0, 0, 0, 0.453, 0.19);
    ring(axis, metal, 0, 0, 0.1, 0.417, 0.012);
    oval(axis, shell, 0, 0, 0.099, 0.419, 0.417, 0.14);
    ring(axis, foam, 0, 0, 0.185, 0.332, 0.015);
    disk(axis, shell, 0, 0, 0.215, 0.282, 0.06);
    for (let k = -1; k <= 1; k++)
      block(axis, foam, [0.036, 0.177 - 0.06 * Math.abs(k), 0.022], [k * 0.07, 0, 0.25], 0.011);
  }
  const cobalt = finish(0x315fe4, 0.08),
    blue = finish(0x849efe, 0.2);
  for (const [i, g] of [left, right].entries()) {
    block(g, i ? cobalt : blue, [1.12, 1.77, 0.85], [0, 0.891, 0], 0.076);
    for (const [y, r] of [
      [0.578, 0.449],
      [1.356, 0.237],
    ]) {
      disk(g, shell, 0, y, 0.435, r, 0.045);
      ring(g, foam, 0, y, 0.456, r * 0.824, 0.048);
      disk(g, foam, 0, y, 0.46, r * 0.725, 0.015);
      oval(g, shell, 0, y, 0.462, r * 0.43, r * 0.43, 0.085);
      ring(g, metal, 0, y, 0.445, r, 0.012);
    }
    g.scale.setScalar(i ? 0.91 : 1.04);
  }
}

export function games(main, left, right) {
  const pearl = finish(0xe8edf8, 0.06),
    shadow = finish(0x151624, 0.18),
    accent = finish(0x3062ff, 0.33);
  cylinder(main, shadow, 0, 0.055, 0, 0.83, 0.1, 0.76);
  block(main, shadow, [1.05, 2.09, 0.53], [0, 1.15, 0], 0.11);
  for (let i = 0; i < 9; i++) block(main, shadow, [0.947, 0.034, 0.42], [0, 2.049 + i * 0.021, 0], 0.008);
  for (const s of sides) {
    for (const [base, h] of [
      [0.12, 0.76],
      [0.926, 1.42],
    ]) {
      const shell = block(main, pearl, [1.208, h, 0.077], [0, base + h / 2, s * 0.288], 0.034);
      const coords = shell.geometry.attributes.position;
      for (let i = 0; i < coords.count; i++) {
        const t = (coords.getY(i) + shell.position.y - 1.01) / 1.4,
          x = coords.getX(i);
        coords.setZ(i, coords.getZ(i) + s * (0.126 * t * t + 0.066 * x));
        coords.setX(i, x * (1 + 0.156 * t * t));
        coords.setY(i, coords.getY(i) + Math.max(t, 0) * x * 0.136);
      }
      shell.geometry.computeVertexNormals();
    }
    arc(
      main,
      accent,
      [
        [0.615, 0.95, s * 0.311],
        [0.627, 1.57, s * 0.328],
        [0.668, 2.18, s * 0.41],
      ],
      0.015,
    );
  }
  for (const y of [0.52, 0.686]) block(main, pearl, [0.023, 0.038, 0.161], [0.532, y, 0], 0.01);
  for (const [i, g] of [left, right].entries()) {
    const body = i ? pearl : finish(0x446cff, 0.1);
    const pad = group(g, 0, 0.663, 0);
    pad.rotation.x = -0.42;
    block(pad, shadow, [1.71, 0.632, 0.493], [0, 0, 0], 0.24);
    block(pad, body, [0.672, 0.356, 0.104], [0, 0.122, 0.248], 0.042);
    for (const s of sides) {
      const handle = group(pad, s * 0.652, 0, 0);
      handle.rotation.z = s * 0.312;
      oval(handle, body, 0, -0.156, 0.06, 0.323, 0.607, 0.346);
      block(handle, shadow, [0.33, 0.145, 0.273], [0, 0.373, 0.014], 0.069);
      disk(pad, shadow, s * 0.255, -0.167, 0.295, 0.14, 0.15);
      disk(pad, shadow, s * 0.255, -0.167, 0.396, 0.132, 0.08);
    }
    for (const a of [0, pi / 2, pi, 1.5 * pi]) {
      disk(pad, shadow, 0.615 + 0.153 * Math.cos(a), 0.072 + 0.153 * Math.sin(a), 0.398, 0.055, 0.039);
    }
    for (const a of [0, pi / 2])
      block(pad, shadow, [0.327, 0.095, 0.066], [-0.614, 0.062, 0.396], 0.026).rotation.z = a;
    g.scale.setScalar(0.87);
  }
}

export function informatica(main, left, right) {
  const aluminum = finish(0xbfc6d2, 0.44, 0.32),
    black = finish(0x181a26, 0.15),
    keys = finish(0x292e3b),
    white = finish(0xe4e6ec);
  block(main, aluminum, [2.41, 0.102, 1.55], [0, 0.093, 0], 0.045);
  block(main, keys, [2.13, 0.019, 0.73], [0, 0.147, -0.247], 0.009);
  for (let row = 0; row < 5; row++)
    for (let k = 0; k < 14; k++) {
      if (row === 4 && k > 3 && k < 10) continue;
      const space = row === 4 && k === 3;
      place(
        main,
        new T.BoxGeometry(space ? 1.026 : 0.132, 0.025, 0.115),
        black,
        space ? -0.074 : (k - 6.5) * 0.15,
        0.165,
        -0.522 + row * 0.139,
      );
    }
  block(main, finish(0x939aa7, 0.3), [0.896, 0.012, 0.447], [0, 0.146, 0.44], 0.006);
  block(main, aluminum, [0.876, 0.012, 0.427], [0, 0.15, 0.44], 0.006);
  const lid = group(main, 0, 0.13, -0.739);
  lid.rotation.x = -0.27;
  block(lid, aluminum, [2.412, 1.573, 0.082], [0, 0.807, 0], 0.041);
  block(lid, black, [2.376, 1.527, 0.032], [0, 0.807, 0.036], 0.016);
  print(lid, wallpaper(["#4a28ac", "#ffc7ab", "#ff611f"]), 2.273, 1.365, 0, 0.82, 0.055, 0.035);
  disk(lid, keys, 0, 1.54, 0.055, 0.018, 0.005);
  block(lid, keys, [0.198, 0.426, 0.014], [0.997, 1.282, -0.043], 0.006);
  const ceramic = finish(0xef983c, 0.06, 0.26);
  cylinder(left, ceramic, 0, 0.497, 0, 0.409, 0.976, 0.468);
  ring(left, ceramic, 0.49, 0.497, 0, 0.298, 0.08);
  ring(left, ceramic, 0, 0.991, 0, 0.44, 0.033).rotation.x = pi / 2;
  cylinder(left, finish(0x48200f), 0, 0.992, 0, 0.399, 0.012);
  oval(right, black, 0, 0.184, 0, 0.441, 0.19, 0.706);
  oval(right, white, 0, 0.227, 0, 0.457, 0.29, 0.723);
  beam(right, keys, [0, 0.383, -0.57], [0, 0.516, 0], 0.012);
  oval(right, keys, 0, 0.479, -0.293, 0.055, 0.076, 0.139);
  right.rotation.y = 1.25;
}
