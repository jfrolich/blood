# remote

Calls a service that runs somewhere else, such as a Wasm module in the page or a server, as if it ran
here. The two sides share one Blood service, so the compiler checks both against it.

```blood
namespace shared

@derive(std.Json)
pub struct Note { id: u64, text: str }
@derive(std.Json)
pub enum Refused { Empty, TooLong { most: u32 } }

@derive(remote.Api)
pub service Notes {
    fn list() -> Vec<Note> fails { remote.Error }
    fn add(text: str) -> Note fails { Refused, remote.Error }
}
```

The derive writes the near end as two layers, `Notes.Wasm` and `Notes.Remote`, and the far end as
`Notes.answer`. A caller only sees the service, so a test can provide a layer of its own instead:

```blood
let note = try { shared.Notes.add(draft)? } catch { shared.Refused.TooLong { most } => .., _ => .. }
```

## A server

The page sends its calls to one address, and waits for each:

```blood
provide { remote.web.Server("/rpc"), shared.Notes.Remote } { .. }
```

The server is an ordinary [`http`](../http/README.md) app with a layer that does the work:

```blood
layer App: http.App needs { shared.Notes } {
    fn routes(mut b: http.RouterBuilder) fails { http.RouteConflict } { b.add(.Post, "/rpc", 0)? }
    fn handle(mut req: http.Request) -> http.Response {
        if http.unmatched_response(req) is .Some(res) { return res }
        remote.server.reply(req) { r => shared.Notes.answer(r) }
    }
}
```

`reply` checks nobody's identity: sign visitors in before it, as for any other route. It takes only
`application/json`, so a page of another site can't send a call in a visitor's name unless your server
allows that site.

## A Wasm module

Native Blood in the page answers at once, so a component may call it while it renders:

```blood
namespace native
@export("blood_answer")
pub fn answer(request: [u8]) needs { remote.wasm.Page } {
    remote.wasm.serve(request) { r => provide { calc.Here } { calc.Words.answer(r) } }
}
```

```blood
pub fn work() -> js.Module { js.wasm("native.answer") }
provide { remote.web.Wasm(work()), calc.Words.Wasm } { .. }
```

`blood build page --emit js -o out` builds the module too, as `out/native/answer.wasm`. The package
that holds `native.answer` declares `ffi: Ffi { symbols: ["blood_answer"] }`. Vite copies the `.wasm`
file into its build; with esbuild, copy it next to the bundle yourself.

Every call copies its values as text. Wasm pays off for long computations, not for many small calls.

## What can go wrong

Values cross as JSON, so every type needs `std.Json`; a callback or a handle can't cross, and the build
refuses an operation that takes one. The reader on each side checks every field. A failure an operation
declares arrives as that failure. Anything else is a `remote.Error`:

| `remote.Error` | When |
|---|---|
| `Unreachable` | The server is down or answered with an error, or the module trapped |
| `Changed` | The two sides were built from different versions of the service |
| `Malformed` | A request or an answer doesn't have the shape its type says |

An operation that doesn't declare `fails { remote.Error }` stops the program instead. Leave it out only
for a Wasm module built together with the page.
