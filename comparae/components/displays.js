import * as T from "three";
import { arc, block, contactShadows, place } from "./geometry.js";
import { group, pi, sides, finish, oval, cylinder, ring, print, bottle } from "./props.js";
import { celulares, eletronicos, games, informatica } from "./tech-displays.js";
import { roupas, acessorios, calcados, beleza } from "./fashion-displays.js";

function delivery(main, left, right) {
  const bread = finish(0xe68b2a),
    lettuce = finish(0x7caf22),
    meat = finish(0x602a18),
    cheese = finish(0xffb71d),
    white = finish(0xffefca),
    red = finish(0xde2a26);
  function layer(y, r, h, m) {
    const bun = oval(main, m, 0, y, 0, r, h, r);
    const v = bun.geometry.attributes.position;
    for (let i = 0; i < v.count; i++) {
      const x = v.getX(i),
        z = v.getZ(i);
      const jitter = (Math.sin(x * 28) + Math.sin(z * 34)) * (m === meat ? 0.032 : 0.007);
      v.setY(i, Math.sign(v.getY(i)) * Math.abs(v.getY(i)) ** 0.54 + jitter);
      v.setX(i, x * (1 + jitter));
      v.setZ(i, z * (1 + jitter));
    }
    bun.geometry.computeVertexNormals();
  }
  layer(0.227, 0.982, 0.21, bread);
  layer(0.976, 0.962, 0.155, bread);
  for (const y of [0.464, 1.181]) {
    for (let k = 0; k < 23; k++) {
      const a = (k * 2 * pi) / 23;
      const leaf = oval(
        main,
        lettuce,
        0.836 * Math.sin(a),
        y + 0.033 * Math.sin(k),
        0.836 * Math.cos(a),
        0.232,
        0.067,
        0.243,
      );
      leaf.rotation.set(0.243 * Math.cos(k), a, 0.39 * Math.sin(k));
    }
    layer(y + 0.084, 0.978, 0.092, white);
    layer(y + 0.233, 0.989, 0.166, meat);
  }
  for (const s of sides)
    block(main, cheese, [1.59, 0.045, 1.561], [0, 0.568, 0], 0.021).rotation.y = s * 0.327;
  oval(main, bread, 0, 1.696, 0, 1.009, 0.46, 1.009);
  for (let i = 0; i < 77; i++) {
    const a = 2.4 * i,
      r = 0.965 * Math.sqrt(i / 77);
    const seed = place(
      main,
      new T.SphereGeometry(1, 9, 7),
      white,
      r * Math.sin(a),
      1.704 + 0.461 * Math.sqrt(1 - r * r),
      r * Math.cos(a),
    );
    seed.scale.set(0.024, 0.013, 0.053);
    seed.rotation.y = a * 2;
  }
  const fries = finish(0xffc449);
  for (let k = 0; k < 18; k++) {
    const chip = block(
      left,
      fries,
      [0.145, 0.987 + 0.268 * Math.sin(k * 5), 0.15],
      [((k % 6) - 2.5) * 0.196, 1.129, Math.floor(k / 6 - 1) * 0.144],
      0.031,
    );
    chip.rotation.z = -((k % 6) - 2.5) * 0.103 + Math.sin(k) * 0.063;
  }
  block(left, red, [1.226, 0.922, 0.637], [0, 0.476, 0], 0.087);
  for (const s of sides) block(left, white, [0.145, 0.845, 0.029], [s * 0.434, 0.486, 0.326], 0.013);
  cylinder(right, red, 0, 0.728, 0, 0.386, 1.456, 0.553);
  for (let k = 0; k < 3; k++)
    cylinder(right, white, 0, 0.602 + k * 0.156, 0, 0.463 + k * 0.018, 0.08, 0.474 + k * 0.018);
  cylinder(right, white, 0, 1.472, 0, 0.606, 0.067);
  cylinder(right, white, 0, 1.544, 0, 0.541, 0.087, 0.504);
  arc(
    right,
    red,
    [
      [0, 1.567, 0],
      [0, 1.907, 0],
      [0.083, 2.013, 0],
      [0.319, 2.115, 0],
    ],
    0.046,
  );
}

function pets(main, left, right) {
  const yellow = finish(0xfcb529),
    navy = finish(0x202b52),
    ivory = finish(0xfff4dd);
  block(main, yellow, [1.581, 2.133, 0.894], [0, 1.074, 0], 0.177);
  block(main, navy, [1.554, 0.449, 0.884], [0, 0.247, 0], 0.13);
  block(main, yellow, [1.523, 0.163, 0.46], [0, 2.096, 0], 0.068);
  block(main, navy, [1.528, 0.084, 0.231], [0, 2.185, 0], 0.037);
  print(
    main,
    (ctx) => {
      ctx.fillStyle = "#132347";
      ctx.font = "bold 18px Arial";
      ctx.fillText("GranPlus", 50, 22);
      ctx.font = "bold 8px Arial";
      ctx.fillText("M E N U", 50, 34);
      ctx.fillStyle = "#fffae9";
      ctx.beginPath();
      ctx.moveTo(23, 42);
      ctx.lineTo(37, 51);
      ctx.lineTo(63, 51);
      ctx.lineTo(77, 42);
      ctx.lineTo(76, 68);
      ctx.bezierCurveTo(76, 93, 24, 93, 24, 68);
      ctx.fill();
      ctx.fillStyle = "#162c46";
      for (const x of [38, 62]) {
        ctx.beginPath();
        ctx.arc(x, 66, 2.4, 0, 2 * pi);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(46, 70);
      ctx.lineTo(54, 70);
      ctx.lineTo(50, 74);
      ctx.fill();
      ctx.font = "bold 7px Arial";
      ctx.fillText("GATOS ADULTOS", 50, 97);
    },
    1.234,
    1.361,
    0,
    1.183,
    0.451,
  );
  cylinder(left, navy, 0, 0.216, 0, 0.774, 0.422, 0.569);
  ring(left, ivory, 0, 0.432, 0, 0.568, 0.06).rotation.x = pi / 2;
  const kibble = finish(0x783b1a);
  for (let i = 0; i < 48; i++) {
    const a = i * 2.399,
      r = 0.502 * Math.sqrt(i / 48);
    cylinder(left, kibble, r * Math.sin(a), 0.611 - 0.278 * r, r * Math.cos(a), 0.077, 0.096).rotation.z = i;
  }
  const coral = finish(0xf1573d),
    ball = group(right, 0, 0.551, 0);
  oval(ball, coral, 0, 0, 0, 0.549, 0.549, 0.549);
  for (let j = 0; j < 20; j++) ring(ball, coral, 0, 0, 0, 0.546, 0.021).rotation.set(j * 0.083, j * 0.229, j);
  arc(
    right,
    coral,
    [
      [-0.149, 0.051, 0.251],
      [-0.377, 0.026, 0.55],
      [-0.792, 0.026, 0.476],
      [-0.989, 0.024, 0.84],
    ],
    0.027,
  );
}

function bebe(main, left, right) {
  const mint = finish(0x13a6ae),
    aqua = finish(0x89e6de),
    yellow = finish(0xffcb44),
    cream = finish(0xfff5de),
    coral = finish(0xff8062);
  block(main, mint, [2.118, 1.676, 1.199], [0, 0.854, 0], 0.21);
  block(main, aqua, [2.129, 0.486, 1.196], [0, 0.259, 0], 0.17);
  arc(
    main,
    mint,
    [
      [-0.5, 1.524, 0],
      [-0.34, 1.839, 0],
      [0.34, 1.839, 0],
      [0.5, 1.524, 0],
    ],
    0.055,
  );
  print(
    main,
    (ctx) => {
      ctx.fillStyle = "#ffdc56";
      ctx.beginPath();
      ctx.moveTo(50, 18);
      ctx.bezierCurveTo(24, -3, 28, 21, 50, 35);
      ctx.bezierCurveTo(77, 18, 73, -2, 50, 18);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 20px Arial";
      ctx.fillText("Pampers", 50, 55);
      ctx.font = "bold 9px Arial";
      ctx.fillText("CONFORT SEC", 50, 68);
      ctx.fillStyle = "#fffae0";
      ctx.beginPath();
      ctx.roundRect(26, 75, 48, 17, 8);
      ctx.fill();
      ctx.fillStyle = "#164c54";
      ctx.font = "bold 10px Arial";
      ctx.fillText("G  ·  38", 50, 87);
    },
    1.739,
    1.242,
    0,
    0.866,
    0.604,
  );
  cylinder(left, cream, 0, 0.657, 0, 0.145, 1.309);
  [mint, aqua, yellow, coral].forEach(
    (mat, i) => (ring(left, mat, 0, 0.16 + i * 0.297, 0, 0.609 - i * 0.089, 0.164).rotation.x = pi / 2),
  );
  oval(left, yellow, 0, 1.359, 0, 0.23, 0.23, 0.23);
  bottle(right, cream, coral, 1.66, 0.379);
  oval(right, yellow, 0, 1.665, 0, 0.161, 0.226, 0.161);
  for (let i = 0; i < 6; i++)
    block(right, mint, [i % 2 ? 0.168 : 0.26, 0.021, 0.029], [0, 0.326 + i * 0.134, 0.38], 0.01);
}

const arrange = {
 livros,brinquedos,
  celulares,
  eletronicos,
  games,
  informatica,
  acessorios,
  roupas,
  calcados,
  beleza,
  delivery,
  pets,
  bebe,
};
export function display(scene, id) {
  const main = group(scene),
    side = group(scene),
    right = group(scene);
  const leftProp = group(side),
    rightProp = group(right);
  rightProp.rotation.y = -0.48;
  arrange[id](group(main), leftProp, rightProp);
  const shade = contactShadows();
  const box = new T.Box3();
  for (const root of [main, side, right]) {
    const size = box.setFromObject(root).getSize(new T.Vector3());
    shade(root, 0, 0, size.x * 1.68, Math.max(size.z * 1.5, 0.98), 0.31);
    shade(root, 0, 0, size.x * 1.12, Math.max(size.z, 0.47), 0.44);
  }
  return { main, side, right };
}

// Two original, illustrative displays for the book and toy departments.
function livros(main,left,right) {
  const gold=finish(0xffbd53,.19),paper=finish(0xfff1d5),blue=finish(0x273e89),red=finish(0xeb644f),teal=finish(0x178280);
  function book(g,m){
    block(g,paper,[1.47,2.041,.304],[0,1.075,0],.029);
    for(const s of sides)block(g,m,[1.557,2.135,.06],[0,1.074,s*.174],.028);
    block(g,m,[.149,2.136,.408],[-.736,1.073,0],.068);
    for(const y of [.18,.28,1.858,1.958])block(g,gold,[.157,.031,.421],[-.736,y,0],.014)
  }
  book(main,blue);
  print(main,ctx=>{
    ctx.fillStyle="#ffdd88";ctx.font="bold 11px Georgia";ctx.fillText("O PEQUENO",50,19);ctx.fillText("PRÍNCIPE",50,32);
    for(let i=0;i<19;i++){ctx.beginPath();ctx.arc(8+(i*17)%84,40+(i*11)%57,i%3===0?1:.45,0,pi*2);ctx.fill()}
    ctx.beginPath();ctx.ellipse(50,68,25,18,0,0,pi*2);ctx.fill();
    ctx.strokeStyle="#ff8e76";ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(50,68,40,8,-.28,0,pi*2);ctx.stroke()
  },1.32,1.92,.048,1.072,.21);
  [teal,red,gold].forEach((m,i)=>{const row=group(left,0,.196+i*.36,-.88);book(row,m);row.scale.setScalar(.875);row.rotation.set(pi/2,i*.1,0,"YXZ")});
  for(const s of sides){const row=group(right,s*.245,0,0);book(row,s===1?teal:red);row.scale.setScalar(s===1?.74:.66);row.rotation.y=-1.18}
}
function brinquedos(main,left,right){
 const plush=finish(0xf3a756),pink=finish(0xfb659e),blue=finish(0x3773de),mint=finish(0x31beac),cream=finish(0xfff5d7),yellow=finish(0xffcb42);
 const toy=group(main,0,1.079,0);toy.rotation.x=-.23;
 ring(toy,plush,0,0,0,.693,.389);
 ring(toy,pink,0,0,.131,.70,.362);
 for(let i=0;i<42;i++){
   const a=i*2.399, r=.47+(i%7)*.078;
   const z=.134+Math.sqrt(.362**2-(r-.7)**2);
   block(toy,[cream,blue,yellow,mint][i%4],[.04,.129,.059],[Math.sin(a)*r,Math.cos(a)*r,z],.019).rotation.z=i;
 }
 for(let i=0;i<3;i++)block(left,[pink,blue,yellow][i],[.598,.598,.598],[(i%2-.5)*.645,.304+Math.floor(i/2)*.6,0],.09);
 oval(right,mint,0,.69,0,.69,.69,.69);
 for(const k of [-1,0,1])ring(right,cream,0,.69,0,.682,.025).rotation.y=k*pi/3;
}
