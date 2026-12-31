# @sdxc/stories

See any view of a Remix app in any state, and check that every one still renders.

A story is a view with sample props: a refused form, an empty list, a secret that shows once. `sdxc pkg stories` finds every `*.stories.tsx` file in an app and serves a page to browse them, with no database, session or controller behind it.

## Installation

```sh
npm add -D @sdxc/stories @sdxc/kit
```

[`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit) brings the `sdxc` command that runs it. Install [Bun](https://bun.com) too, since the stories server runs on it. The app needs Remix v3 and may run anywhere.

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
sdxc pkg stories --port 4000
```

Run it from the app's folder. Every story opens in an iframe with its own width, color scheme and direction, at a URL you can share, and the page reloads when you save.

Links and forms point at routes the stories server does not have, so the story stays where it is. A line under it says where the link or form was going, and opens to show each field it would have sent.

### Check them

```sh
sdxc pkg stories check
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

An island may also import a stylesheet of its own, with `import "./map.css"` or `import("./map.css")`.

## API

The package exports types only, so nothing of it reaches the app.

### `Stories`

The type of a story file's default export: a record of names to functions that return a view. The first story is the one the file opens on.

### `StoryFrames`

The type of the `frames` a story file may export: functions that return a view, by the path of a `<Frame>`'s `src`.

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

## Pattern: Open a menu or a dialog

A control with `data-story-press` is pressed once the story's islands work, so the story opens on what the press shows.

```tsx
import type { Stories } from "@sdxc/stories";

import { DeleteDialog } from "./delete-dialog";

export default {
	open: () => (
		<>
			<button commandfor="delete" command="show-modal" data-story-press="">
				Delete
			</button>
			<DeleteDialog id="delete" invoice="INV-1" />
		</>
	),
} satisfies Stories;
```

When the component renders that button itself, put the attribute on an element around it, with a selector for the button: `<div data-story-press="[aria-label=Menu]">`. The first match is pressed, and the browser console warns when there is none.

## Pattern: Fill a frame

A `<Frame>` loads a route of the app, so a story shows the route's name in its place. Export `frames` to answer it instead. Each function receives the frame's address.

```tsx
import type { Stories, StoryFrames } from "@sdxc/stories";

import { Frame } from "remix/component";

import { Bill } from "./bill";

export const frames = {
	"/bill": (url) => <Bill hours={Number(url.searchParams.get("hours"))} />,
} satisfies StoryFrames;

export default {
	fortyHours: () => <Frame name="bill" src="/bill?hours=40" />,
} satisfies Stories;
```

An island that reloads the frame with another `src` gets the answer for that address.

## Pattern: Reuse a story in a browser test

A story file is a plain module, so a [Vitest browser test](https://vitest.dev/guide/browser/) mounts the same state you look at and checks what a person sees.

```tsx
// invoice-list.browser.test.tsx
import { render } from "remix/component/test";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";

import stories from "./invoice-list.stories";

test("marks an overdue invoice", async () => {
	let { cleanup } = render(stories.overdue());
	onTestFinished(cleanup);

	await expect.element(page.getByText("INV-1")).toBeVisible();
	await expect.element(page.getByText("Overdue")).toBeVisible();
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

## Pattern: Take a screenshot of a story

Every story is a page of its own at `/stories/<path>/<name>`, so any browser tool can open one while the server runs.

```ts
import { chromium } from "playwright";

let browser = await chromium.launch();
let page = await browser.newPage({ colorScheme: "dark" });
await page.goto("http://localhost:4000/stories/app/invoice-list/overdue");
await page.screenshot({ path: "invoice-list-overdue.png" });
await browser.close();
```

## Pattern: Fail a build on a broken story

```json
{
	"scripts": {
		"stories": "sdxc pkg stories",
		"test": "sdxc pkg stories check && vitest run"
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
