# Todos in React

A React app written in Blood: components, hooks, a form, and a dropdown from the npm package
`react-select`. The list logic in [`src/model.blood`](src/model.blood) has no React in it, so
`blood test` runs it.

## Build and run

A build checks its whole workspace first, so give the app a small one with the two packages it uses. From a
checkout, with `blood` and Node installed:

```sh
mkdir /tmp/todos
cp -r examples/react-todos pkg/js pkg/react /tmp/todos
cd /tmp/todos
echo 'Workspace { members: ["*"] }' > workspace.blood
blood test
blood build todos --emit js -o react-todos/web/target/js --watch
```

Leave that running, since it builds again after each change. In another terminal:

```sh
cd /tmp/todos/react-todos/web && npm install && npm start
```

Then open the address `esbuild` prints, and reload it after a change.

[`src/app.blood`](src/app.blood) becomes `web/target/js/todos.jsx`.
[`pkg/react`](../../pkg/react/README.md) explains what the build supports.
