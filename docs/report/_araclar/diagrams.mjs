// sekiller.html içindeki çizimleri PNG'ye çevirir (docs/report/sekiller/final/).
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { withBrowser } from "./cdp.mjs";
const out = (n) => resolve(import.meta.dirname, "../sekiller/final", n);
await withBrowser(async (p) => {
  await p.viewport(1100, 900, 2);
  await p.goto(pathToFileURL(resolve(import.meta.dirname, "sekiller.html")).href, { settle: 300 });
  await p.shot(out("d_architecture.png"), { selector: "#arch" });
  await p.shot(out("d_states.png"), { selector: "#states" });
  await p.shot(out("d_pipeline.png"), { selector: "#pipeline" });
});
