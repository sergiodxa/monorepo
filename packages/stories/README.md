# @sdxc/stories

See any view of a Remix app in any state, and check that every one still renders.

A story is a view with sample props: a refused form, an empty list, a secret that shows once. `sdxc pkg stories` finds every `*.stories.tsx` file in an app and serves a page to browse them, with no database, session or controller behind it.

## Installation

```sh
npm add -D @sdxc/stories @sdxc/kit
```

[`@sdxc/kit`](https://www.npmjs.com/package/@sdxc/kit) brings the `sdxc` command that runs it. Install [Bun](https://bun.com) 1.5 or later too, since the stories server runs on it. The app needs Remix v3 and may run anywhere.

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

### Take screenshots

```sh
sdxc pkg stories screenshot app/invoice-list.tsx --width xs,1280 --scheme both
```

It writes a picture of each story of that view and prints where each one is, so a coding agent can look at its change without opening a browser. It uses the Chrome, Chromium or Edge already installed, and needs no server running.

### See what a change reaches

```sh
sdxc pkg stories diff main
```

It draws the stories of your working copy and of the commit your branch started from, and opens a browser only for those whose HTML, scripts or styles are not the same. The page it writes shows each one that looks different, before and after.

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

An island may also import a stylesheet of its own, with `import "./map.css"` or `import("./map.css")`. `import.meta.glob` works in an island too, with relative patterns and the `import` and `eager` options. So do imports of JSON, of a file's text (`./notes.md?raw`) and of a script's address (`./worker.js?worker&url`).

## API

The main entry point exports types only, so nothing of it reaches the app.

### `Stories`

The type of a story file's default export: a record of names to functions that return a view. The first story is the one the file opens on.

### `StoryFrames`

The type of the `frames` a story file may export: functions that return a view, by the path of a `<Frame>`'s `src`.

### `SkipDiff`

The type of the `skipDiff` a story file may export, for stories that look different every time: `true` for all of them, or a list of their names.

### `StoriesConfig`

The type of the `config` that `.config/stories.tsx` may export. Every field is optional.

- `viewports`: widths in CSS pixels by name. Defaults to `{ xs: 390, sm: 640, md: 768, lg: 1024, xl: 1280 }`.
- `public`: the folder of static files, from the app's root. Defaults to `"./public"`.

### `mountStory(story, width?)`

From `@sdxc/stories/test`, for Vitest browser tests. Renders what a story returns in a box of `width` CSS pixels and returns the box. Needs `vitest`.

### `sdxc-stories`

Serves the browsing page and every story, on this machine only. Its bar sets the width, color scheme and direction of the open story, and the size of a grid drawn over it to check alignment.

- `--port`, `-p`: the port to listen on. Defaults to `4000`, and `0` picks a free one.

### `sdxc-stories check`

Renders every story once and lists the ones that fail. It exits `0` when all render, `1` when one fails and `2` when the app's config cannot load.

- `--json`: prints the report as JSON.

### `sdxc-stories screenshot [stories...]`

Writes a PNG of each story and prints its path. A story is named by its path, as `app/invoice-list/overdue`. A view, a story file or a folder stands for all of its stories, and leaving it out takes every story.

- `--width`, `-w`: a width in pixels or the name of a viewport. Separate several with commas. Defaults to `1280`.
- `--scheme`, `-s`: `light`, `dark` or `both`. Defaults to `light`.
- `--dir`, `-d`: `ltr`, `rtl` or `both`. Defaults to the direction the page declares.
- `--text-size`: the browser's text size as a percentage. Defaults to `100`.
- `--touch`: a touch screen, with no hover.
- `--more-contrast`, `--reduced-transparency`, `--forced-colors`: what a reader can ask of their system.
- `--print`: the page with its print styles.
- `--grid`, `-g`: draws a grid over the page with cells of this many pixels, to check alignment.
- `--height`: the height of the window. Defaults to `800`.
- `--scale`: picture pixels per CSS pixel, to see fine detail. Defaults to `1`.
- `--out`, `-o`: the folder to write to. Defaults to `node_modules/.cache/sdxc-stories`.
- `--json`: prints the report as JSON.

A picture holds the whole page, with reduced motion, once its islands, images and fonts are ready. With a modal open it ends with the window, as the page behind it is out of reach. The command exits `0` when every story has its picture, `1` when one fails and `2` when a path names no story or there is no browser. Set `BUN_CHROME_PATH` to use another browser.

### `sdxc-stories diff <ref> [stories...]`

Compares the stories with those of a branch, a tag or a commit, from where the current work split from it. It takes the options of `screenshot`, and writes `index.html` and the pictures that changed to `node_modules/.cache/sdxc-stories/diff`.

Both versions are drawn on this machine with the clock stopped and every animation still, so no picture is kept in the repository. The other version is checked out in a temporary folder, and its packages are installed there with Bun.

It exits `0` when every story renders, whatever changed, `1` when one fails and `2` when there is nothing to compare, such as a name Git does not know.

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
import { mountStory } from "@sdxc/stories/test";
import { expect, test } from "vitest";
import { page } from "vitest/browser";

import stories from "./invoice-list.stories";

import "../app/styles.css";

test("marks an overdue invoice", async () => {
	mountStory(stories.overdue(), 390);

	await expect.element(page.getByText("INV-1")).toBeVisible();
	await expect.element(page.getByText("Overdue")).toBeVisible();
});
```

The width is optional, and the story leaves the page when the test ends. Import the stylesheets your `.config/stories.tsx` does, since a test does not read it.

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

## Pattern: Let a coding agent see its changes

Tell the agent about the command in the file it reads its instructions from.

```md
<!-- AGENTS.md -->

After changing a view, run `sdxc pkg stories screenshot <path of the view> --scheme both` and look at
the pictures it prints. Add `--width xs` to see it on a phone.
```

Under a picture's path come the errors and warnings its page logged. The pictures keep their names from one run to the next, so copy the folder first to compare before and after.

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
