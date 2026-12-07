# ADR-217: `@sdxc/desktop` gives a window native tabs, sheets and path rules

## Status

**Accepted** - 2026-12-06

## Background

A `@sdxc/desktop` window is one `WKWebView` browsing the app's loopback origin
([ADR-214](./ADR-214-desktop-pages-over-loopback-http.md)). Every screen is a page inside that
view, so an app that wants a sidebar, toolbar tabs or a modal sheet draws them in HTML. Those
imitations miss what the native controls give for free: a source list with SF Symbols and badges,
a sheet that blocks only its window, each section keeping its own Back and Forward, and the
window coming back on the page each section was showing.

Hotwire Native solves the same problem for mobile apps: native chrome and navigation around
web views, with a path configuration that decides whether a link pushes a screen, opens a modal or
switches a tab. This ADR plans the equivalent for macOS, plus a JS module so pages and server
code can drive it and get a value back from a sheet.

## Context

### What the host already has

| Piece                | File                  | Today                                                                 |
| -------------------- | --------------------- | --------------------------------------------------------------------- |
| A window             | `PageWindow.swift`    | One `WKWebView` per `NSWindow`, with every navigation and UI delegate |
| Window tabs          | `WindowTabs.swift`    | macOS window tabbing, one shared `tabbingIdentifier`, `window.newTab` |
| Restoration          | `WindowRestore.swift` | Saves each window's path, frame and tab leader at quit                |
| Chrome               | `WindowChrome.swift`  | Title bar style, vibrancy, find bar container                         |
| The `windows` module | `NativeWindows.swift` | `AppWindow` handles by opaque string id; `navigate` loads a path      |
| The calling window   | `Native.swift`        | `Host.caller` is the window whose page made a native call, else `nil` |

`Host.caller` only exists for calls made from a page. A call from the server bundle, even one made
while handling a request a page sent, falls back to the key window.

### How Remix's client navigation sees a link

`run()` from `remix/component` listens to the Navigation API's `navigate` event and intercepts
same-origin navigations. Its listener (`runtime/navigation.ts` in `@remix-run/component` 1.2.0)
checks `canIntercept`, `hashChange`, `downloadRequest` and the origin, and never
`defaultPrevented`. A `navigate` listener of ours that cancels the event would race Remix's
`intercept()` call. A `click` or `submit` listener on `window` runs at the end of the event's
dispatch, after the page's own handlers and before the browser creates any `navigate` event, so
calling `preventDefault()` there means Remix never sees the navigation at all.

A form submitted through Remix's navigation follows its redirect inside `fetch()`, so the page
never sees the redirect's destination as a navigation of its own.

### `WKWebView.interactionState`

Since macOS 12 a web view exposes its session history (the back/forward list with each entry's
URL and same-document state) as an opaque value that can be archived and assigned back to a
fresh view. That covers both restoring a tab at launch and reloading a tab whose view was freed.

## Decision

Navigation is opt-in through `window.navigation` in `defineApp()`. Without it every window keeps
one web view, and nothing below changes.

### Config

```ts
import { defineApp } from "@sdxc/desktop/config";

export default defineApp({
	name: "Notes",
	identifier: "com.example.notes",
	window: {
		restore: true,
		tabbing: "automatic",
		navigation: {
			style: "sidebar",
			unloadAfter: "10 minutes",
			tabs: {
				inbox: { label: "Inbox", symbol: "tray", href: "/" },
				archive: { label: "Archive", symbol: "archivebox", href: "/archive" },
				tags: { label: "Tags", symbol: "tag", href: "/tags" },
			},
			paths: [
				{ match: "/notes/:id/edit", open: "sheet", width: 520, height: 420 },
				{ match: "/notes/new", open: "sheet" },
				{ match: "/archive(/*)", open: "tab:archive" },
				{ match: "/preferences/*", open: "settings" },
				{ match: "/print/*", open: "window" },
			],
		},
	},
});
```

- **`style`** is `"sidebar"`, an `NSSplitViewController` whose source list shows each tab's label,
  SF Symbol (typed as `SFSymbol`) and badge, or `"tabs"`, segments centered in the toolbar.
- **`tabs`** lists the sections in order. Each tab's `href` is the page it opens on the first time
  it is selected.
- **`paths`** are checked in order and the first match wins; a path no rule matches is `push`.
  `match` uses `remix/route-pattern` syntax. The build compiles each pattern to a regular
  expression source in `app.json`, so the Swift host and the page script apply the same rule
  without two matchers.
- **Targets:**

  | `open`      | Effect                                                                  |
  | ----------- | ----------------------------------------------------------------------- |
  | `push`      | Navigates the current tab, adding a history entry                       |
  | `replace`   | Navigates the current tab, replacing its current entry                  |
  | `sheet`     | Opens the path in a sheet on the window, with its own view and history  |
  | `tab:<key>` | Selects that tab and navigates it to the path                           |
  | `settings`  | Opens the Settings window on the settings page whose `href` is the path |
  | `window`    | Opens the path in a new window                                          |

  The build fails on a `tab:` naming no tab, and on a `settings` rule whose pattern matches no
  `SettingsPageSpec` `href`.

- **`unloadAfter`** is a `DurationInput` from `@sdxc/duration`, or `false` to keep every loaded
  tab. The build converts it with `toMs()`, so `app.json` carries milliseconds.
- **Tab keys are typed** once the app augments `NavigationTypes`, as `SettingsTypes` types setting
  keys:

  ```ts
  declare module "@sdxc/desktop/macos/navigation" {
  	interface NavigationTypes {
  		tabs: "inbox" | "archive" | "tags";
  	}
  }
  ```

### Links and forms

Path rules apply to every same-app link and form a page shows. `data-mac-open` overrides the
rules for one element and takes any target, `push` included to keep a link in its tab:

```tsx
<a href="/notes/12/edit">Edit</a>
<a href="/notes/12" data-mac-open="sheet">Peek</a>
<a href="/archive/12" data-mac-open="push">Open here</a>
<form method="post" action="/notes" data-mac-open="tab:inbox">…</form>
```

The host injects a script into page views, as it does for drag regions and context menus. The
script listens for `click` and `submit` on `window` in the bubble phase, so a page handler that
already called `preventDefault()` keeps the event. A link or form whose target is anything other
than `push` is prevented there and handed to the host, carrying the form's method and body for a
submit. The host sends a handed-over form from a document on the app's origin (the destination's
page, or a one-off document that submits while it loads), so the loopback server's same-origin
check sees it as the page's own submission. A click with a modifier key, a non-primary button, a `target`, a `download` attribute or
a URL off the app's origin is left alone, and so is a form with a file input, which stays in its
view. `push` and
`replace` stay in the page, so Remix's navigation handles them; `replace` adds `history:
"replace"` to the navigation Remix runs.

The host applies the same rules in `decidePolicyFor` to link and `GET` form loads the script did
not see, and `navigation.visit()`, `AppWindow.navigate()` and a URL the app opens apply them too.
A redirect lands in the view that followed it.

`data-mac-` is the prefix every page attribute of the package uses (`data-mac-context`,
`data-mac-context-menu`, `data-mac-drag`, `data-mac-no-drag`, `data-mac-drop`), renamed from
`data-desktop-*` ahead of this design; a host for another platform can revisit the name.

### `@sdxc/desktop/macos/navigation`

```ts
import * as navigation from "@sdxc/desktop/macos/navigation";
import { isFailure } from "@sdxc/result";

let here = await navigation.tab(); // { window, key: "inbox", path: "/", title, canGoBack, canGoForward }
await navigation.select("archive");
await navigation.visit("/archive/12", { tab: "archive" });
await navigation.visit("/notes/12", { replace: true });
await navigation.back();
await navigation.forward();
await navigation.setBadge("inbox", 3);

let edited = await navigation.sheet<{ saved: boolean }>("/notes/12/edit", { signal });
if (isFailure(edited)) return; // cancelled by the user, or aborted by the signal

await navigation.dismiss({ saved: true }); // from the sheet's page or its requests

let stop = navigation.on("visit", ({ window, key, path }) => {}, { signal });
```

```ts
export interface NavigationTypes {}

export type TabKey = NavigationTypes extends { tabs: infer Key extends string } ? Key : string;

export type Target = "push" | "replace" | "sheet" | "settings" | "window" | `tab:${TabKey}`;

export interface TabInfo {
	window: string;
	key: TabKey;
	path: string;
	title: string;
	canGoBack: boolean;
	canGoForward: boolean;
}

export interface Scope {
	window?: AppWindow;
}

export function tab(options?: Scope): Promise<Result<TabInfo, NativeError>>;
export function tabs(options?: Scope): Promise<Result<TabInfo[], NativeError>>;
export function select(key: TabKey, options?: Scope): Promise<Result<void, NativeError>>;
export function visit(
	path: string,
	options?: Scope & { tab?: TabKey; replace?: boolean; open?: Target },
): Promise<Result<void, NativeError>>;
export function back(options?: Scope): Promise<Result<boolean, NativeError>>;
export function forward(options?: Scope): Promise<Result<boolean, NativeError>>;
export function sheet<T = unknown>(
	path: string,
	options?: Scope & { width?: number; height?: number; signal?: AbortSignal },
): Promise<Result<T, NativeError>>;
export function dismiss(value?: unknown): Promise<Result<void, NativeError>>;
export function setBadge(
	key: TabKey,
	value: number | string | null,
): Promise<Result<void, NativeError>>;
export function on<Type extends NavigationEventType>(
	type: Type,
	listener: (event: NavigationEvents[Type]) => void,
	options?: DesktopListenerOptions,
): () => void;
```

- `back()` and `forward()` answer `false` when there is no entry to move to.
- `visit()` with `tab` selects that tab and skips the rules; with `open` it uses that target as
  `data-mac-open` would.
- `sheet()` succeeds with the value the sheet passed to `dismiss()`. Esc, the sheet's close
  button or the window closing fail it with `cancelled`; its `signal` closes the sheet and fails
  it with `aborted` (ADR-216). A sheet opened from a sheet with `sheet()` stacks on it; a second
  sheet from a view that already has one open fails with `busy`. A link or form a sheet's page
  shows that the rules send to `sheet` stays in that sheet, so a form posting back to its own
  sheet path lands there.
- `dismiss()` fails with `not-found` outside a sheet.
- `setBadge()` is app-wide: every window's shell shows the badge on that tab.
- An unknown tab or a closed window fails with `not-found` and a path without a leading `/` with
  `invalid`. Without `window.navigation`, `tab()`, `tabs()`, `select()` and `setBadge()` fail with
  `unavailable`; `visit()`, `back()`, `forward()`, `sheet()` and `dismiss()` work in any window.

Events arrive as a new `navigation` entry in `DesktopEvents`, and pages receive them as
`desktop:navigation` DOM events:

| `state`  | When                                                                                   |
| -------- | -------------------------------------------------------------------------------------- |
| `select` | A tab is shown, by the user or a call                                                  |
| `visit`  | A tab or sheet lands on a path, client navigations included (the host follows the URL) |
| `unload` | A background tab's view was freed; the next `select` reloads it                        |

### Which view a call acts on

- **From a page**, a call acts on the view that made it, as `Host.caller` does today.
- **From the server during a request**, a call acts on the view that sent the request. Each page
  view sets `applicationNameForUserAgent` to carry its view id; the loopback server reads the id,
  removes it from `User-Agent` before the router sees the request, and passes it with the request
  to the bridge, where `serve()` keeps it in the request's async context. An action can then
  `navigation.dismiss(value)` the sheet that posted to it, or `visit()` another tab after a form
  POST, which is how a redirect after a client submit reaches another tab.
- **Outside a request** (a command, a host event), a call acts on the key window's selected tab,
  or the window `options.window` names.

`windows.current()` from the server uses the same rule, so it names the window whose page sent
the request.

### Host structure

- **`PageView`** takes the `WKWebView` and its delegates out of `PageWindow`: navigation policy,
  downloads, panels, `window.open`, the crash reload and title tracking. A window owns one
  `PageView` per loaded tab plus its sheets, and `Host.caller` becomes a `PageView`.
- **`NavigationShell`** builds the sidebar or toolbar tabs from `app.json`, swaps the selected
  tab's view into the content area, and adds Back and Forward to the toolbar and the Go menu
  (⌘[ and ⌘]). `goBack()` on a view fires a `traverse` navigation that Remix's own listener
  handles.
- **Sheets** are an `NSWindow` with one `PageView`, presented with `beginSheet`. Inside a sheet,
  `push` and `replace` navigate the sheet, and any other target dismisses it with `cancelled`
  before opening the target.
- **Settings** opens `SettingsWindow` on the page tab or row whose `href` matched.
- **Memory.** A tab's view loads the first time the tab is selected. A background tab idle for
  `unloadAfter`, or any background tab when `DispatchSource.makeMemoryPressureSource` reports
  `.warning`, saves its `interactionState`, removes its view and emits `unload`; the next
  `select` builds a view and assigns the saved state back, so the page reloads from the router
  with its history intact. Page state that lives only in the DOM, such as unsaved form input, is
  lost. The selected tab and sheets are never unloaded.
- **Window tabbing** keeps working as a Finder window does: each window, or window tab, is a full
  shell with its own selected tab and views, and ⌘N or the tab bar's "+" opens a shell on the
  first tab (or `window.newTab`). With `style: "tabs"` the build sets `tabbing` to `disallowed`,
  so a window never shows a row of window tabs above a row of section tabs.
- **Restoration** saves, per window, the selected tab and each loaded tab's `interactionState`
  (base64 in the defaults entry) beside the path, so a tab comes back with its back/forward list;
  an unloaded tab saves the state it was unloaded with. A smoke run still starts fresh.
- **Title.** The window shows the selected view's `<title>`, as today, and `AppWindow.setTitle`
  still overrides it.

### Existing modules

- `AppWindow.navigate(path)` applies the path rules in the window's selected tab.
- `AppWindow.info().path` is the selected tab's path.
- `windows.open(path)` opens a shell whose tab is the one the rules pick for `path`, else the
  first tab navigated to `path`. The app's root `/`, which a launch opens, shows the first tab on
  its own `href` unless a tab or rule claims `/`.

## Consequences

### Positive

- **Native sections and sheets from routes** - an app gets a source list or toolbar tabs, per-tab
  history and modal sheets by declaring tabs and rules; its screens stay Remix routes.
- **Links need no JS** - a plain `<a href>` follows the rules, and `data-mac-open` covers the
  exceptions.
- **Modal results** - `sheet()` answers what the sheet dismissed with, so "edit then refresh"
  is one awaited call, and an action can dismiss the sheet that posted to it.
- **Requests know their view** - server calls made while handling a request act on the view that
  sent it, which also makes `windows.current()` exact on the server.
- **Tabs come back whole** - restoration and unloading keep each tab's back/forward list.

### Negative

- **Memory** - each loaded tab is a web view; with several windows that multiplies, which
  `unloadAfter` and memory pressure only bound.
- **Unloaded tabs lose DOM state** - a tab freed in the background reloads its page, so unsaved
  input there is gone.
- **Redirect targets are not ruled** - a redirect after a client form POST lands in the same
  view; sending it elsewhere takes a `navigation.visit()` from the action.
- **`User-Agent` carries a view id** - the router never sees it, but a page reading
  `navigator.userAgent` does.

### Neutral

- **Opt-in** - apps without `window.navigation` keep one view per window and the current
  `windows` behavior.
- **Static rules** - rules ship in `app.json` at build time, where Hotwire Native fetches its path
  configuration at runtime; the server is local, so a rule changes with a rebuild.

## Implementation Plan

### Phase 1: `PageView`

**Priority:** High

1. Move the web view and its delegates from `PageWindow` into `PageView`; `PageWindow` owns one.
2. Make `Host.caller` a `PageView` and update the modules that read it.
3. Tag each view's requests through `applicationNameForUserAgent`, strip the tag in the loopback
   server, and carry the view id into `serve()`'s async context.

### Phase 2: Config and rules

**Priority:** High

1. Add `WindowSpec.navigation` to `src/config.ts`, validation, and the compiled `app.json` shape.
2. Inject the click/submit hook that applies the rules and reads `data-mac-open`.
3. Apply the rules in `decidePolicyFor`.

### Phase 3: Shell, sheets and the module

**Priority:** High

1. `NavigationShell` for both styles, Back/Forward, badges.
2. Sheets with `dismiss` values, `cancelled` and `aborted`.
3. `src/macos/navigation.ts` with tests against the stubbed handler, the `navigation` event, and
   the `windows` changes.

### Phase 4: Memory and restoration

**Priority:** Medium

1. Lazy tab loading, idle and memory-pressure unloading.
2. `interactionState` in `WindowRestore`, window tabbing rules for `style: "tabs"`.
3. `DESKTOP_SMOKE` runs covering tab switches, a sheet round trip and an unload.

## Alternatives Considered

### 1. Cancel Remix's `navigate` event

A `navigate` listener registered before `run()` could call `preventDefault()` for ruled paths.

**Rejected because**: Remix's listener does not check `defaultPrevented`, so it would still try to
intercept a cancelled navigation, and the result depends on listener order.

### 2. Attribute only, rules for full loads

Pages would route natively only with `data-mac-open`, and the rules would apply only to full
document loads and `visit()`.

**Rejected because**: every link to a sheet path would need the attribute repeated, and a missing
one silently pushes the sheet's page into the tab.

### 3. Keep every tab alive, or load every tab eagerly

**Rejected because**: memory grows with tabs times windows for sections the user may never open
again; lazy loading with unloading keeps switching instant for recent tabs.

### 4. Server calls act on the key window

**Rejected because**: an action could not dismiss the sheet that posted to it without the page
sending its own id, and a request from a background window would act on the wrong one.

### 5. Hotwire-style reserved redirect paths for dismissing

An action would redirect to a reserved `/__desktop/navigation/dismiss` path.

**Rejected because**: the loopback server cannot tell which view followed the redirect without
the same view tag, and with the tag a direct `dismiss()` call is simpler.

## References

- [ADR-211: A macOS window runs Remix inside WebKit](./ADR-211-macos-webkit-remix-shell.md)
- [ADR-213: Declared config and typed native calls](./ADR-213-desktop-native-bridge.md)
- [ADR-214: Pages over loopback HTTP](./ADR-214-desktop-pages-over-loopback-http.md)
- [ADR-216: Cancellation takes an `AbortSignal`](./ADR-216-desktop-cancellation-takes-an-abort-signal.md)
- [Hotwire Native path configuration](https://native.hotwired.dev/reference/path-configuration)
- [`WKWebView.interactionState`](https://developer.apple.com/documentation/webkit/wkwebview/interactionstate)

## Current Progress

- [x] Phase 1: `PageView`
- [x] Phase 2: Config and rules
- [x] Phase 3: Shell, sheets and the module
- [x] Phase 4: Memory and restoration
