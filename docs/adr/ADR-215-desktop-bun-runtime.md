# ADR-215: `@sdxc/desktop` can run the server in a bundled Bun process

## Status

**Accepted** - 2026-12-06

Builds on [ADR-214](./ADR-214-desktop-pages-over-loopback-http.md): pages still browse the
loopback server; only where the router runs changes.

## Background

The router runs in a hidden WebKit view. That keeps an app around 2.5 MB and needs nothing beyond
macOS, but the server gets web APIs only: Node built-ins are browser stand-ins or native-module
replacements, `bun:sqlite` and Node-only npm packages do not run, and every process, socket and
file goes through a native call. Some apps need a real server runtime.

## Decision

`defineApp({ runtime: "bun" })` (default `"webkit"`) moves the router into a Bun executable inside
the bundle. The same `serve(router)` call works in both runtimes.

- **Build.** `build` and `dev` compile the server entry with `bun build --compile
  --target=bun-darwin-<arch>` into `Contents/Helpers/<name> Server`, after a generated first module
  that connects the native channel. A `--universal` build compiles both architectures and joins them
  with `lipo` (Bun's executables are ordinary Mach-O files, and the joined one runs on both). Page
  assets build as before, and `Resources/server` is left out. `app.json` carries `runtime`.
- **Signing.** The helper is signed before the app with the hardened runtime and
  `com.apple.security.cs.allow-jit`. Measured with an Apple Development signature: without
  `allow-jit` Bun starts but its JIT stays off (a numeric loop took 12 s instead of 1.9 s);
  `allow-unsigned-executable-memory` and `disable-library-validation` are not needed. A sandboxed
  build adds `app-sandbox` and `inherit`, and the helper ran inside the app's sandbox.
- **Host.** When the loopback server listens, the host makes a folder `desktop-<pid>` (mode
  `0700`) in its temporary directory, listens there on `native.sock` (mode `0600`), and starts the
  helper with `Process`. The environment names `http.sock`, `native.sock`, a 256-bit token, the
  origin, Application Support and `Resources`. Windows load once the helper reports it listens;
  events wait in the queue meanwhile.
- **HTTP.** The loopback server keeps every rule of ADR-214 (`Host`, session cookie, origin), strips
  its cookie, and forwards each accepted request to `http.sock` as HTTP/1.1 with
  `Connection: close`. The answer streams back: a `Content-Length` body whole when it arrived whole,
  anything else re-chunked as it comes. A WebSocket upgrade is forwarded with its handshake headers,
  and after the helper's `101` both connections become a byte tunnel. A page that disconnects
  cancels the helper's connection, which aborts `request.signal`.
- **Native channel.** One Unix socket carries newline-delimited JSON: the helper writes `hello` with
  the token, then `call` frames and `ready`; the host writes `reply` and `event` frames. `call()`
  looks for this channel on `globalThis` before WebKit's message handler, so every native module and
  `on()` work unchanged. A connection without the token is dropped.
- **Server API.** `serve()` sees Bun and `DESKTOP_HTTP_SOCKET` and runs `Bun.serve({ unix, fetch,
  websocket })`, creating the socket under umask `077`. A route's `upgradeWebSocket()` gets the same
  `DesktopSocket`, opened through Bun's `server.upgrade`. Streaming and `fetch()` are Bun's own.
- **Life.** A helper that exits is started again after 0.25 s, doubling to at most 10 s, and the
  delay resets once a run lasted 30 s. Modules release what the old process owned, a `crash` event
  is sent, and the helper exits when its channel closes, so it never outlives the host. Its output
  becomes `server:` lines in the host log. `dev` recompiles it and restarts it before reloading
  windows. Socket folders of dead hosts are removed at launch.
- **Storage.** Bun has no `localStorage`, so `createFileStorage(file?)` keeps a `KeyValueStorage`
  in one JSON file (by default in Application Support), replaced atomically on every write.
  `remix/data-table/sqlite` with `bun:sqlite` works and has real transactions.

## Consequences

- An app costs about 60 MB more per architecture (the notes app is 62 MB, its helper 60 MB) and
  about 130 MB more as a universal build; launch adds a process start.
- Node built-ins, Bun APIs and Node-only npm packages work in the server, and `fetch()` has no CORS.
- Page and server no longer share `localStorage`, and the server's own `fetch("/")` has no session
  cookie. The smoke run skips its shared-storage check in this runtime.
- Two processes and two sockets per app: the host owns both and proxies HTTP in Swift, so
  `bun run smoke` covers the proxy (the notes app's whole smoke run passes under Bun).
- Notarization and App Store review each see an embedded JIT runtime, which needs checking per app.

## Alternatives considered

- **Pipes on the helper's stdin and stdout for native calls.** Any library that writes to stdout
  would corrupt the channel; a socket keeps stdout free for logs.
- **Helper serving TCP on 127.0.0.1 directly.** That would need a second port with its own
  rebinding and session rules; a Unix socket in a user-private folder is reachable only by the user,
  and the loopback server already enforces everything.
- **Embedding JavaScriptCore with Node shims in the host.** That repeats Bun's work with less of it.

## References

- [ADR-214](./ADR-214-desktop-pages-over-loopback-http.md)
- `packages/desktop/templates/host/BunRuntime.swift`, `HelperProxy.swift`
- `packages/desktop/src/bun-serve.ts`, `bun-channel.ts`, `bun-entry.ts`, `file-storage.ts`,
  `build-bun-runtime.ts`
