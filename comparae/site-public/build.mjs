import {build} from "esbuild";
import {cp,mkdir,copyFile} from "node:fs/promises";
await build({entryPoints:["worker.js"],bundle:true,minify:true,platform:"browser",target:"es2022",format:"esm",outfile:"dist/server/index.js"});
await mkdir("dist/.openai",{recursive:true});
await copyFile(".openai/hosting.json","dist/.openai/hosting.json");
await cp("drizzle","dist/.openai/drizzle",{recursive:true});
