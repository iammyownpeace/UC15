import { build } from "esbuild";

await build({
  entryPoints: ["closing-scene.tsx"],
  outfile: "assets/closing-tiles.js",
  bundle: true,
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  legalComments: "eof",
});
