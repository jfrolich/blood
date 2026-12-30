# React in Blood

`blood build app --emit js -o DIR` turns Blood into ES modules. A function that takes one props
struct (or nothing) and returns a `react.Element` becomes an ordinary React function component, so
it works inside any React app, and any React component works inside it. It needs React 19.

```blood
namespace app

pub struct CounterProps { start: u32, label: str }

pub fn counter(p: CounterProps) -> react.Element needs { react.Render } {
    let (count, set_count) = react.use_state(p.start)
    react.html { u =>
        u.p("${p.label}: $count")
        if count > 9 { u.strong("That is a lot") }
        u.button("Add one", on_click: react.on { _ => set_count.to(count + 1) })
    }
}
```

This prints:

```jsx
export function Counter(p) {
  const [count, setCount] = useState(p.start);
  return (
    <>
      <p>{`${p.label}: ${count}`}</p>
      {count > 9 && <strong>That is a lot</strong>}
      <button onClick={() => { setCount($.u32(count + 1)); }}>Add one</button>
    </>
  );
}
```

With `--watch` the command keeps running and builds again after each change. A dev server such as Vite
then shows the change and components keep their state. Every module gets a `.d.ts` file, so TypeScript
code can use it, and a source map, so the browser's debugger and error traces show the Blood source.

[`examples/react-todos`](../../examples/react-todos/README.md) is a whole app with a bundler setup.
`blood map pkg/react --docs` lists the elements, attributes, events and hooks.

## State

The variable holds what this render shows, so changing it in place doesn't build. The setter changes the
state:

```blood
let (names, set_names) = react.use_state<Vec<str>>([])
let (count, set_count) = react.use_state(0u32)

set_count.to(5)                         // another value
set_count.update { prev => prev + 1 }   // a value made from the latest one
set_names.update { prev =>
    let next = prev.clone()
    next.push("Ada")
    next
}
```

`update` sees the changes made just before it, so two in a row both count. A clone shares what you don't
change, so the other items of a list stay the same objects and `React.memo` skips them.

## Binding npm

[`js.bind`](../js/bind/README.md) writes bindings from a package's TypeScript types. By hand they are
short too.

A binding is a function whose body is one call from `pkg/js` or `pkg/react`. Its Blood signature is
what callers are checked against; nothing checks it against the JavaScript.

```blood
/// `<Select>`, the default export of react-select. Fields are props: `is_searchable` is `isSearchable`.
pub fn select(mut u: react.Ui, props: SelectProps) { react.component("react-select", "default") }
/// A hook from a library: it needs `react.Hooks`, so the hook rules cover it.
pub fn use_media(query: str) -> bool needs { react.Hooks } { js.import("react-responsive", "useMediaQuery") }
/// A function that only computes, which a component may call, and one that acts, which it may not.
pub fn clsx(names: Vec<str>) -> str { js.import("clsx", "default", pure: true) }
pub fn track(event: str) { js.expr("window.analytics.track(#0)") }
/// A store, made once when the module loads.
pub fn store() -> Store { js.once { => create_store() } }
```

A prop left at the default its struct declares is not written, so the library's own default applies.
`js.unset()` is the default for a prop without a useful one. `impl js.Kebab for Side {}` spells an
enum's variants as a library wants them (`"bottom-left"`), and `impl js.Snake for User {}` keeps a
struct's fields as a server sends them (`created_at`).

A prop that takes several kinds of value is an enum whose variants are written without a tag:

```blood
/// `number | "auto" | string[]`
pub enum Size { Auto, Px(f64), Of(Vec<str>) }
impl js.Kebab for Size {}
impl js.Untagged for Size {}
```

## Waiting

There is no `await` to write. A binding with `wait: true` waits, and so does what calls it; the build
prints `async` and `await` where they belong. `all`, `race` and `with_timeout` work as in native code.

```blood
let load = react.on { _ =>
    try {
        let (user, stats) = all { get_user(id)?, get_stats(id)? }
        set_text.to("${user.name} came ${stats.visits} times")
    } catch { js.Error { message, .. } => set_text.to(message) }
}
```

An effect may wait too. When something it reads changes, or the component goes away, React stops it
at the wait it is in and cancels its request, so an old answer never overwrites a new one. Its `defer`
and `errdefer` run then, and its layers and scopes close, as when a failure leaves it:

```blood
react.use_effect { =>
    let socket = open_room(props.id)
    defer socket.close()
    set_status.to("connecting")
    try { listen(socket) { text => add(text) }? } catch { js.Error { message, .. } => set_status.to(message) }
}
```

A cleanup may wait too, and runs to its end; only native code cuts a `sleep` in it short. React does
not wait for it: the next run of the effect starts at once.

A component can't wait while it renders: give it a promise and read that with `react.use_promise`
inside a `u.suspense`. `js.start` makes a promise, and `js.try_getter_later` gives a library such as
React Query a function that returns one.

## Generators and streams

A `for` loop reads anything JavaScript can loop over, and `each` reads what comes piece by piece, such
as an answer that is still arriving:

```blood
for key in params.keys().iter() { log(key) }
js.fetch("/answer")?.parts().each { text => add(text) }?
```

`js.generator` and `js.stream` make them. The block stops at `give` until the next item is wanted, and a
stream's block may wait in between. When the loop ends early, or its task is stopped, the block ends at
that `give` and runs its `defer`:

```blood
pub fn squares(n: u32) -> js.Iterable<u32> { js.generator { out => for i in 0..n { out.give(i * i) } } }

pub fn ticks(ms: i64) -> js.Stream<u32> needs { std.tasks.Tasks } {
    js.stream { out =>
        defer log("no more ticks")
        let n: u32 = 0
        while true { out.give(n); n += 1; rest(ms) }
    }
}
```

Both are ordinary to JavaScript: `squares` gives an iterable and `ticks` an async iterable. A function
that takes the `js.Yield` or the `js.Out` can give items too, and call itself.

A library that runs generators, such as redux-saga, takes a `function*`. What a saga asks of the library
is a binding with `yields: true`, and reads as a plain call:

```blood
pub fn take(kind: str) -> Action { js.import("redux-saga/effects", "take", yields: true) }
pub fn call<A, R>(f: js.Fn<fn(A) -> js.Promise<R>>, a: A) -> R fails { js.Error } {
    js.import("redux-saga/effects", "call", yields: true)
}

pub fn root(api: Api) -> js.Fn<fn() -> js.Generator<()>> {
    js.getter_yielding { => while true { let user = load(api, take("load").id); show(user) } }
}
```

A function that yields can't also wait, and can't yield while a component renders, inside `all`, `race` or
`fork`, or in a method of a trait from `std`. The build says so where it happens.

## Next.js and server components

A function named `default` is its module's default export, which is how Next.js finds a page:
`app.page.default` is the page in `app/page.jsx`. A module that uses hooks or handlers starts with
`"use client"`.

A component that `needs { react.Server }` runs on the server only. It may wait for its data while it
renders, and it has no hooks. It can show a component that needs `react.Render` from another
namespace; the other way around does not compile.

```blood
pub fn default(p: PageProps) -> react.Element needs { react.Server } {
    let releases = load_releases()
    react.html { u => for r in releases { u.show(release, ReleaseProps { release: r.clone() }, r.tag) } }
}
```

## Services

A component that `needs { Api }` gets the service from the component that shows it, down from the one
that has `provide { Api = Server("/api") } { .. }`. Another layer in its place is a test double.

The time, random numbers, requests and storage are services too. Shared code only says what it needs, and
each program provides its own layers:

| Service | In a page, Node or Bun | Native | In a test |
|---|---|---|---|
| `std.sys.Clock` | `js.Clock` | `std.sys.Clock.Live` | `std.sys.Clock.Test` |
| `std.sys.Random` | `js.Random` | `std.sys.Random.Live` | `std.sys.Random.Fixed` |
| `http.Client` | `http.web.Fetch` | `http.Client.Host` and a `tls.Tls` | `http.Client.Stub` |
| `storage.Store` | `storage.web.Local` in a page, `storage.dir.Files(dir)` in Node or Bun | `storage.dir.Files(dir)` | `storage.Store.Memory` |
| `js.Page`: the title and the elements | `js.Page.Live` | none | your own |

`js.Browser` is `js.Clock`, `js.Random` and `js.Page.Live` in one. Any function may provide these layers, also
a component. Provide them once, where the page starts:

```blood
pub fn start() {
    provide { react.Mount, js.Browser, http.web.Fetch, storage.web.Local } {
        let .Some(at) = js.Page.node_by_id("root") else { return }
        react.create_root(at).render(react.html { u => u.mount(app) })
    }
}
```

A layer that keeps something in a `let`, such as `storage.Store.Memory`, belongs there: a component would start
it anew on every render, so the build refuses that.

[`remote`](../remote/README.md) makes the layer for a service that runs on a server or in a Wasm module.

## What the build checks

- A hook runs on every render, in the same order: never in a condition, a loop, a callback, or after
  an early return, and only in a function that has `react.Render` or `react.Hooks`.
- A render only computes: it does not call a binding that acts, read a `Ref`, or wait. The message
  names the calls that lead there.
- A component is shown by name, so React keeps its state, and an element in a loop has a `key`.
- A callback JavaScript keeps does not change a local variable, or read one that changes.
- Nothing changes a value a hook gave: `.clone()` it first.
- Nothing changes a value after JSX or a hook got it. Fill a list first and show it after, or change a
  `.clone()`.
- `react.use_effect` and `react.use_memo` get their dependency list from what their block reads.

Together these cover the nine [Rules of React](https://react.dev/reference/rules). Two warnings of React's
linter are left to it: state set at once in an effect, which is right when it reads something outside
React, and libraries that React Compiler skips. A binding that says `pure: true` and still acts goes unnoticed.

The output passes React's own linter and compiler. The build does not memoize; run React Compiler
in your bundler for that. `.clone()` copies nothing until a part changes, so `memo` and React Compiler
still see the rows of a list that stayed the same.

## Values

| Blood | JavaScript |
|---|---|
| Integers up to 32 bits | Numbers that trap on overflow |
| `u64`, `i64` | Numbers up to 2^53, and a `BigInt` past it, which TypeScript sees as `$.Long`, a `number` or a `bigint` |
| `f64`, `f32` | Numbers; which bits a NaN has is up to the JavaScript engine |
| `str` | A string; `.len()` still counts UTF-8 bytes |
| `Vec`, slices, tuples | Arrays |
| `.None` | `undefined`; `null` from JavaScript reads as `.None` too |
| `Filter.All`, `Shape.Rect { w, h }` | `"All"`, `{ $: "Rect", w, h }` |
| A struct | An object with camel case names |
| `fail E {}` | A thrown `BloodError`; `js.Error` is an ordinary `Error` |

`js.to_json` and `js.from_json` write these forms.

## Not supported

The build names each definition it can't print and writes nothing. Today that is a `Tasks` layer of
your own, and code that calls C. Of `std.sys`, the streams, files, environment, processes,
clock and random numbers work in Node and Bun; sockets, terminals, file locks and memory maps do not.
In a page the streams write to the console, the clock and random numbers work, and files and processes
fail with the error `ENOSYS`. A module only exports
`main`, so start a program with `import("./app/tool.js").then((t) => process.exit(t.main()))`.

There is no Blood for a decorator or a class: write those in JavaScript and bind them.
