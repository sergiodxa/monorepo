# @sdxc/stories

See any view of a Remix app in any state, and check that every one still renders.

A story is a view with sample props: a refused form, an empty list, a secret that shows once. `sdxc-stories` finds every `*.stories.tsx` file in an app and serves a page to browse them, with no database, session or controller behind it.

## Installation

```sh
npm add -D @sdxc/stories @sdxc/cli @remix-run/data-schema
```

The command line reads its flags with [`@sdxc/cli`](https://www.npmjs.com/package/@sdxc/cli) and `@remix-run/data-schema`, and runs on [Bun](https://bun.com), so install Bun too. The app needs Remix v3 and may run anywhere.

## Usage

### Write a story

A story file sits beside the view it shows. Each key names a state, and each value returns the view in it.

```tsx
// invoice-list.stories.tsx
import type { Stories } from "@sdxc/stories";

import { InvoiceList } from "./invoice-list";

export default {
	empty: () => <InvoiceList invoices={[]} />,
	overdue: () => <InvoiceList invoices={[{ id: "INV-1", total: "$40.00", overdue: true }]} />,
} satisfies Stories;
```

### Browse them

```sh
npx sdxc-stories --port 4000
```

Run it from the app's folder. Every story opens in an iframe with its own width and color scheme, at a URL you can share, and the page reloads when you save.

### Check them

```sh
npx sdxc-stories check
```

It renders each story once and compiles the browser code of its interactive components, without a browser or a server.

### Load the app's styles

An optional `.config/stories.tsx` imports the app's CSS and exports the layout around each story.

```tsx
// .config/stories.tsx
import type { StoriesConfig } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import "../app/styles.css";

export const config = {
	viewports: { phone: 390, desktop: 1280 },
	public: "./static",
} satisfies StoriesConfig;

export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => <main class="page">{handle.props.children}</main>;
}
```

TypeScript skips folders whose name starts with a dot, so add `.config/**/*` to the `include` of the app's `tsconfig.json`.

## API

The package exports types only, so nothing of it reaches the app.

### `Stories`

The type of a story file's default export: a record of names to functions that return a view. The first story is the one the file opens on.

### `StoriesConfig`

The type of the `config` that `.config/stories.tsx` may export. Every field is optional.

- `viewports`: widths in CSS pixels by name. Defaults to `{ xs: 390, sm: 640, md: 768, lg: 1024, xl: 1280 }`.
- `public`: the folder of static files, from the app's root. Defaults to `"./public"`.

### `sdxc-stories`

Serves the browsing page and every story, on this machine only.

- `--port`, `-p`: the port to listen on. Defaults to `4000`, and `0` picks a free one.

### `sdxc-stories check`

Renders every story once and lists the ones that fail. It exits `0` when all render, `1` when one fails and `2` when the app's config cannot load.

- `--json`: prints the report as JSON.

## Pattern: Show a whole page

A view that renders its own `<html>` keeps its document and skips the layout. The stylesheet and the script that hydrates its islands are added to its `<head>`.

```tsx
import type { Stories } from "@sdxc/stories";

import { CheckoutPage } from "./checkout-page";

export default {
	cardDeclined: () => <CheckoutPage error="Your card was declined." />,
} satisfies Stories;
```

A layout may render its own `<html>` too, for a theme that has to be on the root element.

## Pattern: See what a form sends

Links and forms point at routes the stories server does not have, so the story stays where it is. A line under it says where the link or form was going, and opens to show each field it would have sent.

## Pattern: Reuse a story in a test

A story file is a plain module, so a test renders the same state you look at.

```tsx
import { render } from "remix/component/test";
import { expect, test } from "vitest";

import stories from "./invoice-list.stories";

test("marks an overdue invoice", () => {
	let { container } = render(stories.overdue());
	expect(container.textContent).toContain("Overdue");
});
```

## Pattern: Answer a component's requests

A component that calls `fetch` gets a 404 from the stories server. To give it another answer, install [MSW](https://mswjs.io) and start it from a small component in the story. `npx msw init public` writes the worker file it needs.

```tsx
import { clientEntry } from "remix/component";

export const UsernameTaken = clientEntry(import.meta.url, function UsernameTaken() {
	if (typeof document !== "undefined") void start();
	return () => null;
});

async function start() {
	let { http, HttpResponse } = await import("msw");
	let { setupWorker } = await import("msw/browser");
	let taken = http.get("/username", () => HttpResponse.json({ available: false }));
	await setupWorker(taken).start({ onUnhandledRequest: "bypass" });
}
```

Render `<UsernameTaken />` beside the component in the story that needs it.

- MSW starts after the page loads, so a request made during load can go out first.
- Two stories open at once share one service worker, and can get each other's answers.
- A worker file in the static folder is deployed with the app unless its build leaves it out.

## Pattern: Fail a build on a broken story

```json
{
	"scripts": {
		"stories": "sdxc-stories",
		"test": "sdxc-stories check && vitest run"
	}
}
```

The check proves that a story renders. Whether it looks right or its clicks work belongs to a test.

## Versioning

Releases are dated rather than semantic. A version is the UTC date it was published, written `YYYY.M.D`, so `2026.9.4` is the release from 4 September 2026. At most one release goes out per day.

Those numbers say when, not what: a later date means a later release and carries no compatibility promise. Any release may change or remove an export.

Depend on one exact date, and move it when you are ready to take the change:

```json
{
	"dependencies": {
		"@sdxc/stories": "2026.9.4"
	}
}
```

A caret or tilde range reads the date as major, minor and patch, so it accepts every later release in the same year. An exact version keeps the upgrade yours to schedule.

## License

MIT

## Author

[Sergio Xalambrí](https://sergiodxa.com)
