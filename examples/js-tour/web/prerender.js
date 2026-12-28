// Writes the page into the built `index.html`, so it can be read before its script has loaded, and
// puts the licences of the fonts beside it.
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";

copyFileSync("target/js/tour_native/answer.wasm", "target/node/answer.wasm");
for (const name of ["OpenMono-OFL.txt", "anton-OFL.txt"]) copyFileSync(`../../../site/vendor/landing-base/public/fonts/${name}`, `target/site/${name}`);
const { html } = await import("./target/node/html.js");
const file = "target/site/index.html";
writeFileSync(file, readFileSync(file, "utf8").replace("<!--page-->", () => html()));
