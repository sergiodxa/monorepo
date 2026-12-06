---
title: Build your first Mac app
description: Serve a Remix router to a native macOS window with serve(), declare the app with defineApp, hydrate islands, then build, sign and open the .app.
section:
    title: Desktop apps
    order: 4.8
order: 1
lastUpdated: 2026-12-06
outcomes:
    - "How a router answers a native window's requests through `serve()`, with no TCP port"
    - "How to declare the app's name, window and menu with `defineApp`"
    - "How to build, sign, open and live-reload the `.app` with `sdxc-desktop`"
---

This guide builds Notes, a Mac app whose window is a Remix router. With
[`@sdxc/desktop`](/api/desktop), a hidden web view runs your server bundle and the visible window
loads `app://local/`; a small Swift host hands each request to `router.fetch()`. Cookies, redirects
and form posts work as they do on a server, and files under `/assets/` come from the app bundle.
The rest of this section adds menus, windows, storage and the rest of macOS to the same app.

Building needs macOS 14 or later with the Xcode command line tools (`xcode-select --install`) and
[Bun](https://bun.sh) on `PATH`, which bundles the server and browser code.

```bash
npm add @sdxc/desktop @sdxc/result remix
```

## Configure TypeScript

The page markup is `remix/component` JSX, and every sample in this section imports through `~/`
from the project root:

```json {% title="tsconfig.json" %}
{
	"compilerOptions": {
		"target": "esnext",
		"module": "esnext",
		"moduleResolution": "bundler",
		"strict": true,
		"noEmit": true,
		"jsx": "react-jsx",
		"jsxImportSource": "remix/component",
		"paths": { "~/*": ["./*"] }
	}
}
```

## Write the routes and the page

Notes has one route: `GET /` lists the notes and `POST /` adds one.

```typescript {% title="routes/web.ts" %}
import { form, route } from "remix/routes";

export default route({ home: form("/") });
```

The document links the stylesheet and the browser entry the build writes under `/assets/`:

```tsx {% title="resources/views/document.tsx" %}
import type { Handle, RemixNode } from "remix/component";

export interface DocumentProps {
	title: string;
	children: RemixNode;
}

export function Document(handle: Handle<DocumentProps>) {
	return () => (
		<html lang="en">
			<head>
				<meta charSet="utf-8" />
				<title>{handle.props.title}</title>
				<link rel="stylesheet" href="/assets/app.css" />
				<script type="module" src="/assets/browser.js"></script>
			</head>
			<body>{handle.props.children}</body>
		</html>
	);
}
```

The page's `<title>` is the window title.

## Handle the form

The controller renders the list and redirects after a post, exactly as it would on a server:

```tsx {% title="app/http/controllers/home.tsx" %}
import { renderToString } from "remix/component/server";
import { createHtmlResponse } from "remix/response/html";
import { createRedirectResponse } from "remix/response/redirect";
import { createController } from "remix/router";

import { CopyButton } from "~/resources/components/copy-button";
import { Document } from "~/resources/views/document";
import routes from "~/routes/web";

const NOTES: string[] = [];

export default createController(routes.home, {
	actions: {
		async index() {
			let html = await renderToString(
				<Document title="Notes">
					<form method="post">
						<textarea name="body" required />
						<button type="submit">Add note</button>
					</form>
					<ul>
						{NOTES.map((note) => (
							<li>
								{note} <CopyButton text={note} />
							</li>
						))}
					</ul>
				</Document>,
			);
			return createHtmlResponse(html);
		},
		async action(ctx) {
			let body = String(
				(await ctx.request.formData()).get("body") ?? "",
			).trim();
			if (body !== "") NOTES.unshift(body);
			return createRedirectResponse(routes.home.index.href(), 303);
		},
	},
});
```

The notes live in memory until the app quits; [Store data](/docs/desktop-apps/store-data) moves
them into SQLite.

## Serve the router to the window

Build the router as usual, then hand it to `serve()` in the server entry, the script the hidden
web view runs:

```typescript {% title="app/initializers/router.ts" %}
import { createRouter } from "remix/router";

import home from "~/app/http/controllers/home";
import routes from "~/routes/web";

export function createWebRouter() {
	let router = createRouter();
	router.map(routes.home, home);
	return router;
}
```

```typescript {% title="bootstrap/server.ts" %}
import { serve } from "@sdxc/desktop";

import { createWebRouter } from "~/app/initializers/router";

serve(createWebRouter(), { storage: localStorage });
```

`storage` is where cookies with an expiry are kept. The hidden view's `localStorage` survives a
quit, so a session cookie does too; without it, every cookie ends with the process. The router
sees each request as `https://local/…`, and a redirect comes back onto `app://local`.

> [!WARNING]
> The server bundle runs in WebKit, so it imports anything that runs in a browser and nothing that
> needs `node:` modules or `cloudflare:workers`. A route may load its controller with `import()`:
> the bundle is split into chunks the hidden view loads on first use.

## Declare the app

The config holds what macOS needs before the server runs: the app's name and bundle identifier,
the window's size, and the menus. A command with `href` opens that path in the window:

```typescript {% title="config/app.ts" %}
import { defineApp } from "@sdxc/desktop/config";

export default defineApp(({ menu }) => ({
	name: "Notes",
	identifier: "com.example.notes",
	version: "1.0.0",
	icon: "icon.png",
	window: { width: 880, height: 640, minWidth: 480, minHeight: 360 },
	commands: {
		"new-note": { label: "New Note", shortcut: "cmd+n", href: "/" },
	},
	menus: [menu("Notes", (item) => [item.command("new-note")])],
}));
```

`icon` is a square PNG of 1024px or more, relative to the config file. Every app gets the app,
File, Edit, View, Window and Help menus with their standard items; `menus` adds yours before
Window.

## Hydrate islands and navigate in place

An island runs in the window's page, where it can call macOS too. Name it with the id the browser
entry looks it up by:

```tsx {% title="resources/components/copy-button.tsx" %}
import type { EntryComponent } from "remix/component";

import { clipboard } from "@sdxc/desktop/native";
import { isSuccess } from "@sdxc/result";
import { clientEntry, on } from "remix/component";

export type CopyButtonProps = { text: string };

export const CopyButton: EntryComponent<CopyButtonProps> = clientEntry(
	"~/resources/components/copy-button#CopyButton",
	function CopyButton(handle) {
		let copied = false;
		return () => (
			<button
				type="button"
				mix={on("click", async () => {
					copied = isSuccess(await clipboard.writeText(handle.props.text));
					void handle.update();
				})}
			>
				{copied ? "Copied" : "Copy"}
			</button>
		);
	},
);
```

WebKit gives a page on a custom scheme no `navigate` event, so Remix's own client navigation never
starts there. `startNavigation` takes its place: same-app links and forms reload the top frame,
which updates the document in place and keeps islands hydrated, and Back and Forward restore the
scroll position. `resolveFrame` makes a form that redirects show the page it landed on:

```typescript {% title="bootstrap/browser.ts" %}
import { resolveFrame, startNavigation } from "@sdxc/desktop/client";
import { run } from "remix/component";

const ISLANDS: Record<string, () => Promise<Record<string, unknown>>> = {
	"~/resources/components/copy-button": () =>
		import("~/resources/components/copy-button"),
};

let runtime = run({
	resolveFrame,
	async loadModule(moduleId, exportName) {
		let load = ISLANDS[moduleId];
		if (load === undefined) throw new Error(`Unknown island module: ${moduleId}`);
		let entry = (await load())[exportName];
		if (typeof entry !== "function")
			throw new Error(`Missing island ${exportName}`);
		return entry;
	},
});

startNavigation(runtime);
```

`navigate(href)` from `@sdxc/desktop/client` navigates the same way from code.

## Build and open the app

`sdxc-desktop build` bundles the server entry, the browser entries and the stylesheets, compiles
the Swift host and signs `dist/Notes.app`. Each `--client` and `--stylesheet` lands in `/assets/`
under its own name, and `--public` copies a folder there as it is:

```json {% title="package.json" %}
{
	"scripts": {
		"build": "sdxc-desktop build bootstrap/server.ts --config config/app.ts --client bootstrap/browser.ts --stylesheet resources/app.css",
		"dev": "sdxc-desktop dev bootstrap/server.ts --config config/app.ts --client bootstrap/browser.ts --stylesheet resources/app.css"
	}
}
```

```bash
npm run build
open dist/Notes.app
```

The build signs with the keychain's Apple Development certificate, else its Developer ID one,
else ad hoc. An Apple-issued identity is what notifications and widgets need, so sign in to Xcode
with your Apple ID once to get the development certificate.

## Develop with live reload

`dev` takes the same flags. It builds and opens the app, and each change under the project
rebuilds the bundles, without recompiling Swift, then reloads the server and the windows:

```bash
npm run dev
```

The app runs with `DESKTOP_DEBUG=1`, which writes the request trace to a log in the temporary
folder and lets Safari's Develop menu attach to both web views. Ctrl-C quits it.

## Test the router

The router is an ordinary fetch router, so a test sends it requests with the URL the bridge uses:

```typescript {% title="app/initializers/router.test.ts" %}
import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

test("adds a note and lists it", async () => {
	let router = createWebRouter();
	let posted = await router.fetch(
		new Request("https://local/", {
			method: "POST",
			body: new URLSearchParams({ body: "Milk" }),
		}),
	);

	expect(posted.status).toBe(303);
	expect(
		await (await router.fetch(new Request("https://local/"))).text(),
	).toContain("Milk");
});
```

## Where to go next

- [Call macOS from your app](/docs/desktop-apps/talk-to-macos) — how native calls answer, how
  events arrive, and how to test both.
- [Menus, commands and shortcuts](/docs/desktop-apps/menus-and-shortcuts) — put the app's actions
  in the menu bar, the Dock, a right-click and a global shortcut.
- [Ship your app](/docs/desktop-apps/ship-your-app) — sign, package, notarize and update it.
