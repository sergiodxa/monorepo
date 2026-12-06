# @sdxc/desktop

Run a Remix fetch router as a native macOS app inside WebKit, with no TCP port and no third-party shell.

A hidden web view runs your server bundle and a visible one shows its pages. The window loads `app://local/`, and a small Swift host hands each request to `router.fetch()` in the hidden view. Cookies, redirects and form posts work as they do on a server, files under `/assets/` are served from the app bundle, and the hidden view's `localStorage` survives a quit.

## Installation

```sh
npm add @sdxc/desktop
```

Building an app needs macOS 14 or later with the Xcode command line tools (`xcode-select --install`), and [Bun](https://bun.sh) on `PATH`.

## Usage

### Serve a router

The server entry builds your router and calls `serve()`. Pass the hidden view's `localStorage` so cookies with an expiry survive a quit:

```ts
import { serve } from "@sdxc/desktop";
import { createRouter } from "remix/router";

let router = createRouter();
router.get(
	"/",
	() =>
		new Response("<h1>Hello from a Mac app</h1>", {
			headers: { "content-type": "text/html; charset=utf-8" },
		}),
);

serve(router, { storage: localStorage });
```

The bundle runs in WebKit, so it can import anything that runs in a browser and nothing that needs `node:` or `cloudflare:workers`. Routes may load their controllers with `import()`: the server bundle is split into chunks the hidden view loads on first use.

### Build the app

```sh
bunx @sdxc/desktop build bootstrap/server.ts --name Notes
open dist/Notes.app
```

Add a browser entry, a stylesheet and a folder of static files, all served under `/assets/`:

```sh
bunx @sdxc/desktop build bootstrap/server.ts --name Notes \
	--client bootstrap/browser.ts \
	--stylesheet resources/app.css \
	--public public
```

Pages link them as `/assets/browser.js`, `/assets/app.css` and `/assets/<file>`.

### Hydrate islands

Client entries hydrate with `run()` from `remix/component`. Keep links and forms as document loads, because a redirect reaches the window as a page that replaces itself, which only a document load runs:

```ts
import { run } from "remix/component";

let navigation: unknown = Reflect.get(window, "navigation");
if (navigation instanceof EventTarget) {
	navigation.addEventListener("navigate", (event) => event.stopImmediatePropagation());
}

run({ loadModule: (url, name) => import(url).then((module) => module[name]) });
```

### Debug and smoke-test the window

`DESKTOP_DEBUG=1` writes the request trace and each page's text to a log in the temporary directory and lets Safari's Develop menu attach to both web views:

```sh
DESKTOP_DEBUG=1 dist/Notes.app/Contents/MacOS/Notes
```

`DESKTOP_SMOKE=<file.js>` also runs that script in the window after every page load and saves a PNG of each page. The script defines `globalThis.__desktopSmoke`, called with 1, 2, … per load; returning `"done"` quits with status 0, and a string starting with `"fail"` quits with status 1:

```js
globalThis.__desktopSmoke = async (load) => {
	if (load === 1) return document.title === "Notes" ? "done" : "fail: wrong page";
};
```

## Command line

```sh
bunx @sdxc/desktop --help
```

With [`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit) installed, `sdxc pkg desktop …` runs the same command line, using the version your project installs.

`build <server>` writes `<out>/<name>.app`. It exits 2 for an input it cannot read and 1 when a bundler or compiler step fails, and `--json` prints `{ app, executable, name, identifier }`.

| Flag                      | Use                                                          |
| ------------------------- | ------------------------------------------------------------ |
| `--name <name>`           | Required. The window title, the menus and the `.app` name    |
| `--identifier <id>`       | The bundle identifier. Defaults to `dev.sdxc.desktop.<name>` |
| `--client <file>`         | A browser entry bundled into `/assets/`; repeatable          |
| `--stylesheet <file>`     | A stylesheet bundled into `/assets/`; repeatable             |
| `--public <dir>`          | A folder copied into `/assets/` as it is                     |
| `--out <dir>`             | Where the `.app` goes. Defaults to `dist`                    |
| `--app-version <version>` | The version Finder shows. Defaults to `0.0.1`                |

## API

### `serve(app: Fetcher, options?: ServeOptions): DesktopHandler`

Installs `app` as the window's server and returns the handler the Swift host calls, which a test can call directly with a method, a URL, headers and a base64 body. The router sees each request as `https://local/…`; redirects come back onto `app://local`.

`options.storage` is where cookies with an expiry are kept; without it, every cookie ends with the process.

`serve()` replaces the realm's `Response` with a subclass whose headers keep `Set-Cookie`, which a browser otherwise drops from a response a script builds.

### `createMemoryStorage(): KeyValueStorage`

A storage that lasts as long as the object, for tests and for state that should end with the process.

### Types

- `KeyValueStorage`: the `getItem`, `setItem` and `removeItem` part of Web Storage. `localStorage` fits it.
- `Fetcher`: anything with `fetch(request: Request): Promise<Response>`, such as a Remix router.
- `DesktopHandler` and `BridgeResult`: the function Swift calls and the status, header pairs and base64 body it reads back.

## Limitations

- macOS only. The window has one origin, so cookie domains are not compared.
- Responses are buffered and base64-encoded on their way to the window, and the server bundle's outbound `fetch()` is subject to CORS like any page's.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/desktop": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
