# Todos in React

A React app written in Blood: components, hooks, a form, and a dropdown from the npm package
`react-select`. The list logic in [`src/model.blood`](src/model.blood) has no React in it, so
`blood test` runs it.

From the repository root, with `blood` and Node installed:

```sh
blood build todos --emit js -o examples/react-todos/web/target/js --watch
```

Leave that running, since it builds again after each change. In another terminal:

```sh
cd examples/react-todos/web && npm install && npm start
```

Then open the address `esbuild` prints, and reload it after a change.

[`src/app.blood`](src/app.blood) becomes `web/target/js/todos.jsx`.
[`pkg/react`](../../pkg/react/README.md) explains what the build supports.
