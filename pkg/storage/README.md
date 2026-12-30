# storage

Small texts kept by name, such as settings or a draft. Code says `needs { storage.Store }`, and each
program picks where the texts are kept:

```blood
pub fn visits() -> u32 needs { storage.Store } fails { storage.Error } {
    let n = (std.num.parse_u32(storage.Store.get("visits")? ?? "0") ?? 0) + 1
    storage.Store.set("visits", "$n")?
    n
}
```

| Layer | Where | From |
|---|---|---|
| `storage.dir.Files(dir)` | A file for each key, natively, in Node or in Bun | `storage.dir` |
| `storage.web.Local` | `localStorage`, until something removes it | `storage.web` |
| `storage.web.Session` | `sessionStorage`, until the tab closes | `storage.web` |
| `storage.Store.Memory` | Nowhere, for a test | `storage` |

A call fails with `storage.Error.Full` when there is no room, and with `Unavailable` when the place can't be
used, such as in a browser that blocks storage.

Nothing here is encrypted, and other scripts of the site can read what a page keeps. For many or large values,
use [`kv`](../kv/README.md) or a database.
