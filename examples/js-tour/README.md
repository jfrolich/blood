# A tour of Blood in JavaScript

The page at <https://blood.submodule.nl>: what `blood build --emit js` makes of Blood,
from plain functions to React components, with every example running. The page is written in Blood, and so is its server.

| Folder | What it is |
|---|---|
| `page/` | The page. `language/`, `idioms/` (React) and `fixed/` hold the examples it shows, and `api.blood` answers its requests |
| `words/` | A service that counts words, which runs in the page, in Wasm and on the server |
| `native/` | `words` as a Wasm module |
| `broken/` | Mistakes that don't build |
| `web/` | The bundler setup, the styles, and the Cloudflare Worker that calls `api.blood` |

The page shows its own files: the Blood, the JavaScript the build wrote, and what the compiler said about each
mistake. `web/vite.config.js` reads them when it bundles, so an example can't differ from what runs.

From the repository root, with a compiler that has `--emit js`, and Node:

```sh
blood build tour --emit js -o examples/js-tour/web/target/js
cd examples/js-tour/web
npm install
npm run refuse   # keeps what the build says of each mistake and what the programs print; BLOOD names another compiler
npm run build    # bundles, and writes the page into index.html
npm run serve    # the page and its server on http://localhost:8787
```

`npx wrangler deploy` publishes it to the address in `web/wrangler.jsonc`. For your own Cloudflare account, change or remove `routes` there.

The first build from the root checks the whole repository. An unoptimized compiler (`blood build --dev`)
hadn't finished that after a quarter of an hour. Later builds check only what changed.

To work on the page, run the first command with `--watch`, leave `npm run serve` running for the
server, and open what `npm run dev` prints.
