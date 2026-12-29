import { existsSync, readFileSync, readdirSync } from "node:fs";
import { defineConfig } from "vite";

/// `import sources from "#sources"`: the Blood this page is made of, the JavaScript it became,
/// and what the compiler and Node said. The page shows these files, so it can't show anything else.
const sources = () => {
  const found = {};
  const add = (dir, as, wanted) => {
    for (const path of readdirSync(dir, { recursive: true })) {
      if (wanted.test(path)) found[as + path] = readFileSync(`${dir}/${path}`, "utf8");
    }
  };
  add("../page", "", /\.blood$/);
  add("../words", "words/", /\.blood$/);
  add("../native", "native/", /\.blood$/);
  add("../broken/app", "broken/", /\.blood$/);
  add("target/js/tour", "", /^((idioms|language)\/.*\.jsx?(\.map)?|language\/(enums|failures)\.d\.ts|(wait|grid|places)\.jsx)$/);
  add("target", "", /^(refused|ran|visited)\.txt$/);
  add("src", "", /^caller\.ts$/);
  for (const path in found) {
    // A map holds its source too, which is here already.
    if (path.endsWith(".map")) found[path] = JSON.stringify({ mappings: JSON.parse(found[path]).mappings });
  }
  return found;
};

export default defineConfig({
  base: "./",
  oxc: { jsx: { runtime: "automatic" } },
  build: {
    outDir: "target/site",
    emptyOutDir: true,
    assetsInlineLimit: 0,
    // Every component here is bundled for the browser, so "use client" has nothing to say.
    rolldownOptions: { checks: { moduleLevelDirective: false } },
  },
  // The fonts are those of blood-lang.org.
  server: { fs: { allow: ["../../.."] }, proxy: { "/api": "http://localhost:8787", "/rpc": "http://localhost:8787" } },
  plugins: [{
    name: "sources",
    resolveId: (id) => id === "#sources" ? "\0sources" : undefined,
    load: (id) => {
      if (id !== "\0sources") return;
      if (!existsSync("target/refused.txt")) throw new Error("run `npm run refuse` first");
      return `export default ${JSON.stringify(sources())}`;
    },
  }],
});
