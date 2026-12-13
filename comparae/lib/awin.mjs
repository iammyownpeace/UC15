import { open, rename, unlink } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { advertisers, fromAwin } from "../functions/_shared/partners.js";
const {
  AWIN_TOKEN: token,
  AWIN_PUBLISHER: publisher,
  AWIN_APPROVED: approved,
  AWIN_LOCALE: locale = "pt_BR",
} = process.env;
const ids = [...new Set((approved || "").split(",").map((x) => x.trim()))];
if (
  !token ||
  !/^\d+$/.test(publisher) ||
  !/^[a-z]{2}_[A-Z]{2}$/.test(locale) ||
  ids.some((id) => !Object.hasOwn(advertisers, id))
)
  throw Error("Confirme as credenciais e os anunciantes aprovados.");
const path = "functions/_shared/approved.json",
  pending = path + ".pending";
const file = await open(pending, "wx", 0o600);
let complete = false;
try {
  const items = new Map();
  for (const [i, id] of ids.entries()) {
    if (i) await new Promise((ok) => setTimeout(ok, 13000));
    const res = await fetch(
      "https://api.awin.com/publishers/" +
        publisher +
        "/awinfeeds/download/" +
        id +
        "-retail-" +
        locale +
        ".jsonl",
      {
        redirect: "error",
        headers: { authorization: "Bearer " + token },
        signal: AbortSignal.timeout(120000),
      },
    );
    if (!res.ok || !res.body) throw Error("Falha ao baixar feed autorizado. HTTP " + res.status);
    const stamp = new Date().toISOString();
    let size = 0;
    const lines = createInterface({ input: Readable.fromWeb(res.body), crlfDelay: Infinity });
    for await (const line of lines) {
      size += line.length;
      if (size > 256000000 || line.length > 2000000) throw Error("Feed excede o limite de importação");
      if (!line.trim()) continue;
      let row;
      try {
        row = JSON.parse(line);
      } catch {
        throw Error("JSONL incompleto");
      }
      const entry = fromAwin(row, id, stamp);
      if (entry && items.size < 2000) items.set(entry.id, entry);
    }
  }
  if (!items.size) throw Error("Nenhuma oferta elegível. O arquivo anterior foi preservado.");
  await file.writeFile(JSON.stringify([...items.values()]));
  complete = true;
} finally {
  await file.close();
  if (!complete) await unlink(pending);
}
if (complete) await rename(pending, path);
