# js.bind

Writes Blood bindings for an npm package from its TypeScript types. Build it once:

```sh
blood build js.bind --emit js -o target/bind
```

Then run it in a folder whose `node_modules` holds the package and TypeScript 5 or 6. Name the
namespace for the bindings, the npm module, and its exports:

```sh
node target/bind/js/bind.js app.select react-select default > app/select.blood
```

It prints props structs, components, hooks, functions, classes, and enums for unions of text or of
several types. The result is ordinary Blood: read it, delete what you don't use, and rename the rest.

A type without a close match in Blood becomes `js.Value`. So does one nested more than two structs deep
or with more than sixteen fields; write those by hand where you need them. TypeScript 7 isn't supported,
because it has no JavaScript API yet.

## Check a binding you wrote

A build that uses npm packages also writes `blood-bindings.ts`, with a line for each binding that only
type checks when the library's own type fits the Blood signature. Nothing imports it. Run
`tsc --noEmit --strict blood-bindings.ts` in the output folder, and an error names the binding that
promises what the library doesn't.
