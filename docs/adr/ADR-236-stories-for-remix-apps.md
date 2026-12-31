# ADR-236: Stories for Remix Apps

## Status

**Accepted** - 2026-12-31 (proposed 2026-12-16)

## Background

Every screen of `apps/r3-auth` was just redesigned. Checking one meant reaching each of its
states: a refused form, an empty list, a long name, a secret that shows once, an expired link.
Each state took a seeded local database, a throwaway account and a cleanup afterwards, over and
over.

The user asked for something like Storybook for Remix apps: see any view in any state without the
app's controllers, database or session. It has to work with any Remix v3 app, so it cannot depend
on how r3-auth is built or require an app to use other `@sdxc/*` packages.

## Context

### What exists today

| Piece                       | What it does                                                                 | Why it is not enough                                                   |
| --------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `@sdxc/mail/previews`       | Lists an app's emails and renders each from sample props, at `/_emails`      | Emails only: no stylesheets, no interactive components, one state each |
| `sdxc-site` previews        | Shows `@sdxc/ui` components in the public docs, with an iframe at two widths | Tied to that site. One example per component, next to the code to copy |
| Vitest Browser Mode         | Mounts one component in Chromium for a test                                  | Nothing to look at, and each test writes its own sample props          |
| Uptime's status page editor | Previews a theme in an iframe, with a width and a light or dark switch       | One page. It proves the switch works                                   |

### What was tried

Throwaway trials on this machine, with Bun 1.4.5 and Chromium 156:

| Question                                               | Result                                                                                                                                                                              |
| ------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Can Bun render the apps' views without Vite?           | Yes. All 147 view and component files in r3-auth, reader and blog import. In Uptime 63 import, and 21 fail because they reach `cloudflare:workers`                                  |
| Does an interactive component work in an iframe?       | Yes. Bun rendered r3-auth's address list, the Remix asset server served its browser code, and clicking "Add another" inside the iframe added an input                               |
| Can the page around an iframe force light or dark?     | Yes. Setting `color-scheme` on the iframe changes `prefers-color-scheme` inside it. WebKit 27.2 does the same                                                                       |
| Can one file import the app's CSS and export a layout? | Yes. `Bun.build` collected three stylesheets in import order, and the layout rendered a story                                                                                       |
| Can the Remix asset server serve that CSS too?         | No. It could not resolve `@import "@sdxc/u/theme.css"` inside `@sdxc/ui/theme.css`. Bun's bundler could                                                                             |
| Can a story use MSW with no help from the tool?        | Yes, in Chromium and WebKit. With MSW started from a small component in the story, r3-auth's username field showed "Taken", and the same field in the next story reached the server |

Browser automation that emulates a color scheme overrides the iframe's `color-scheme`, so a test of
the switch has to turn that emulation off.

## Decision

Add **`@sdxc/stories`**, a package with one command line. `sdxc-stories` finds every
`*.stories.tsx` file in an app and serves a small UI to browse them, and `sdxc-stories check` fails
when one no longer renders. Each story renders in an iframe, at its own
URL, as its own small Remix app.

A story belongs to a view, not to a route. The tool never loads the app's router, controllers,
middleware or bindings.

### 1. A story file

It sits beside the view it shows. It is a plain object: each key is a name the author makes up, and
each value is a function that returns the view in that state.

```tsx
// resources/components/address-list-field.stories.tsx
import type { Stories } from "@sdxc/stories";

import { AddressListField } from "~/resources/components/address-list-field";

/** The props every story of this field shares. */
const FIELD = {
	name: "redirectUri",
	label: "Redirect URIs",
	itemLabel: "Redirect URI",
	placeholder: "https://example.com/callback",
	help: "Add one for each place the app runs.",
	addLabel: "Add another",
	removeLabel: "Remove",
	focusIndex: null,
};

export default {
	empty: () => <AddressListField {...FIELD} values={[]} errors={[]} />,
	several: () => (
		<AddressListField {...FIELD} values={["https://a.com", "https://b.com"]} errors={[]} />
	),
	refused: () => <AddressListField {...FIELD} values={["nope"]} errors={["Not a full address"]} />,
} satisfies Stories;
```

- `Stories` is a record of names to functions. The package exports it as a type, so a story file
  has no runtime dependency on the tool.
- Nothing is detected from the view. The props are type-checked like any other use of it, but no
  tool can say that a state worth showing is missing.
- The first story is the default.
- The functions hold sample data and stand in for no component, so they are outside the rule that a
  reusable piece of markup is a `Handle` component ([ADR-190](./ADR-190-remix-components-not-remixnode-helpers.md)).

How a view gets its text is the app's business. Inline text needs nothing, labels are props, and an
i18n provider goes in the layout below.

### 2. Components that call the server

Some components call `fetch` after they load: r3-auth's username field asks whether a name is free.
The tool does nothing about it. The component makes its request, and a path the stories server does
not have answers 404, which the component already has to handle.

An app that wants another answer uses MSW itself, as any page would. Its service worker file goes in
`public/`, which the tool serves, and a small client component starts it:

```tsx
// resources/components/username-taken.mock.tsx
import { clientEntry } from "remix/component";

/** Answers every username check with "taken" in the story that renders it. */
export const UsernameTaken = clientEntry(import.meta.url, function UsernameTaken() {
	if (typeof document !== "undefined") void start();
	return () => null;
});

async function start() {
	let [{ http, HttpResponse }, { setupWorker }] = await Promise.all([
		import("msw"),
		import("msw/browser"),
	]);
	let worker = setupWorker(
		http.get("/account/username", () => HttpResponse.json({ available: false })),
	);
	await worker.start({ onUnhandledRequest: "bypass" });
}
```

```tsx
// resources/components/username-field.stories.tsx
export default {
	empty: () => <UsernameField {...FIELD} />,
	taken: () => (
		<>
			<UsernameTaken />
			<UsernameField {...FIELD} />
		</>
	),
} satisfies Stories;
```

The README shows this recipe with its limits. MSW starts after the page loads, so a request made
during load can go out first. Two stories open at once, such as in two tabs, can get each other's
answers, since they share one service worker. A worker file in `public/` is also deployed with the
app unless its build leaves it out.

### 3. One optional file per app

`.config/stories.tsx` sits in the same folder as the kit's `.config/sdxc.jsonc`. It imports the
app's CSS, exports a layout, and may export a few settings:

```tsx
// .config/stories.tsx
import type { StoriesConfig } from "@sdxc/stories";
import type { Handle, RemixNode } from "remix/component";

import { THEME } from "~/resources/styles";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

export const config = {
	viewports: { compact: 480, wide: 960 },
	public: "./public",
} satisfies StoriesConfig;

/** Wraps every story with the app's palette. */
export default function StoriesLayout(handle: Handle<{ children: RemixNode }>) {
	return () => <div mix={[THEME]}>{handle.props.children}</div>;
}
```

A layout may render its own `<html>`, as a full page may. `@sdxc/ui`'s theme computes its tokens on
the root element, so a palette set on a `<div>` inside it reaches only some of them; r3-auth's layout
is the app's own document.

| Part           | Needed when                                                                   | Without it               |
| -------------- | ----------------------------------------------------------------------------- | ------------------------ |
| CSS imports    | The app has `.css` files. Styles written with `css()` come with the component | Only `css()` styles load |
| Default export | Stories need a theme, or a provider such as one for translations              | The story renders alone  |
| `viewports`    | The app's breakpoints differ                                                  | `xs` 390 to `xl` 1280    |
| `public`       | Static files live somewhere else                                              | `public/`                |

Everything else has one home, and it is not this file:

| Setting                                 | Home                                                   |
| --------------------------------------- | ------------------------------------------------------ |
| Port                                    | A command flag                                         |
| Chosen width, light or dark, open story | The UI's URL, so a link shows what its sender saw      |
| Import aliases such as `~/`             | The app's `tsconfig.json`                              |
| Story names, groups and order           | The file's path, and the order of the keys in the file |

Paths in `config` start at the app's root. TypeScript skips folders whose name starts with a dot,
so an app adds `.config/**/*` to the `include` of its `tsconfig.json`.

### 4. The command and its server

```bash
bunx sdxc-stories --port 4000
```

Run it from the app's folder. In a monorepo each app has its own stories, styles and command.

| URL                                            | Answers with                                                                      |
| ---------------------------------------------- | --------------------------------------------------------------------------------- |
| `/`                                            | The browsing UI                                                                   |
| `/stories/resources/components/button/primary` | One story, as a complete page. The iframe loads this, and so can a test or a link |
| `/assets/*`                                    | Browser code, compiled on request                                                 |
| `/styles.css`                                  | The CSS that `.config/stories.tsx` imports, as one file                           |
| Anything else                                  | A file from `public/`, or 404                                                     |

Each part uses the tool that worked in the trials:

- **Finding files:** a walk that skips `node_modules` and dot folders, since `import.meta.glob` is a
  Vite feature.
- **Server rendering:** `renderToStream` from the copy of Remix the app itself resolves, so the tool
  and the app never load two. The tool has five paths, so it routes them without a router.
- **Interactive components:** the Remix asset server (`createAssetServer`), which compiles each
  component from its source on request. The story page runs `run()` from Remix, so hydration is the
  same code the app uses.
- **CSS:** `Bun.build`, because it follows `@import` between packages.
- **Reload on save:** `bun --watch` restarts the server when a file it loaded changes, which closes a
  WebSocket the open pages listen on, and they reload.

The server listens on this machine only, since it serves the app's source code.

**Links and forms stay inside.** A story's links and forms point at routes this server does not
have. The story page stops, through the Navigation API, any navigation the component itself did not
handle. One line under the story says where it would have gone, and opens to show the fields it would
have sent.

**Full pages.** A story whose view renders its own `<html>` is served as it is, without the layout.
The tool adds its style and script tags to that page's `<head>`. A page that takes request data, such
as r3-auth's `assets` prop, gets a fixed value from the story.

### 5. Checking every story

```bash
bunx sdxc-stories check
```

It loads every story file, renders each story to HTML inside the layout, and compiles the browser
code of each interactive component it meets, then lists what failed and why. It needs no browser and
starts no server, so it is quick enough for every CI run.

- **Exit codes** follow ADR-187: `0` when every story renders, `1` when one fails, `2` when the
  command is used wrong or `.config/stories.tsx` cannot load. `--json` prints the same report as
  data.
- **One failure does not hide others.** Every story is tried, and a file that cannot be imported is
  reported once.
- **An app with no stories passes**, and the report says none were found.
- **It proves a story renders, not that it looks right or that its clicks work.** Those belong to the
  tests in section 7.

### 6. The browsing UI

First version:

- A sidebar with every story, grouped by folder and file, and a search field.
- The story in an iframe, at each width in `viewports` and at full width.
- A switch between light, dark and the system's setting, done with `color-scheme` on the iframe. In
  Safari that reaches the page's media queries but not `light-dark()`, so the story page pins its own
  `color-scheme` to what its media queries report, when it supports both.
- A blueprint grid around the story, in the story's scheme, so empty space never reads as part of it.
- A link that opens the story alone in a new tab.
- The error, in place of the story, when one fails to render or a file fails to import. Other
  stories keep working.

The UI has its own small styles. It does not use `@sdxc/ui`, so its look never mixes with the app's.

Later, if they are missed: a menu to switch language or theme, editing props in the page, a log of
the events a component sends, clicks and typing that run after a story loads, per-story settings such
as padding, choosing which folders to search, and checking accessibility.

Left out on purpose: generated docs and MDX pages, tags, Figma embeds, combining several apps'
stories, background, measure and outline tools, and an MCP server or agent skills. The layout and the
browser's developer tools cover the visual ones, and an agent can already read story files and open
their URLs.

### 7. Tests

A story file is a module with functions, so any test runner imports it. A misspelled name is a type
error. In a browser test:

```tsx
// resources/components/address-list-field.browser.test.tsx
import { render } from "remix/component/test";

import stories from "~/resources/components/address-list-field.stories";

test("marks the address that was refused", () => {
	let { container } = render(stories.refused());
	expect(container.querySelector("input")?.getAttribute("aria-invalid")).toBe("true");
});
```

| To check                                 | Use                                                 |
| ---------------------------------------- | --------------------------------------------------- |
| That every story still renders           | `sdxc-stories check`, in CI                         |
| A component's behavior or layout         | Its stories, mounted in Vitest Browser Mode         |
| A full page's content                    | Its stories, rendered to HTML with `renderToString` |
| Screenshots, or a `.spec` file           | The story's URL on the running server               |
| What the app saves, refuses or redirects | Controller tests, as today                          |

A story never runs a controller, so it cannot show that the app reaches that state. Controller tests
keep one check per outcome, such as the status and the message shown. Their detailed UI checks, which
need a database and a signed-in person today, can move to stories.

No test is required to prove that a story matches the app. That would be a test for a test. Types
catch a prop that changed, and the controller tests above cover the rest.

### 8. Dependencies

- **Required from the app:** Remix v3, and Bun installed to run the command. The app itself may run
  anywhere.
- **Internal:** the package may use `@sdxc/*` packages such as `@sdxc/cli` and `@sdxc/result`. An app
  never has to install, import or know about them.
- **Remix:** through the scoped `@remix-run/*` packages, as
  [ADR-219](./ADR-219-packages-depend-on-scoped-remix-packages.md) requires.
- **Command line:** built as [ADR-187](./ADR-187-package-command-lines.md) lays out. That ADR gives
  every entry file a Node shebang, so the entry starts the server as a Bun process, and prints how to
  install Bun when it is missing. Restarting that process is also how reload on save works.

### 9. Views that reach Cloudflare

The tool does not replace `cloudflare:workers` with a stand-in. A view that cannot load without it
shows that error, and the view is what should change.

No view or component in the repository imports it directly. Uptime's views call `getViewer()` from
`app/http/middleware/auth.ts`, a module that also sets up sign-in and so reads `env`. Moving
`getViewer()` to its own module should clear most or all of the 21 failures. The page checked for this
plan also reads the team and the viewer from the request, so pages like it need those as props before
they can have stories.

## Consequences

### Positive

- **Any state is one link away**, with no database, account or cleanup.
- **Very little to learn.** A story is a view with props. The one extra file is a component.
- **Nothing ships.** The app never imports a story file or `.config/stories.tsx`, so neither reaches
  production.
- **Sample data is written once** and used for looking, testing and screenshots.
- **Stories cannot break unnoticed**, once an app runs `check` in CI.
- **It pushes views the right way.** A view that takes props is easy to show. One that reads the
  request is not.

### Negative

- **No real URLs.** Stories cannot be walked as a flow. The app itself is the place for that.
- **A story can show a state the app never produces.** Types do not catch it.
- **It needs Bun**, including in apps that run on Node.
- **A second build of the same code.** Apps build with Vite and stories with Bun and the Remix asset
  server, so a Vite-only feature such as `import.meta.glob` fails in a story.
- **r3-auth's page stories are long at first**, because its views take every label as a prop. Letting
  those views translate their own text would shorten them, as a separate change in r3-auth.

### Neutral

- `@sdxc/mail/previews` stays. Emails have a subject, a text part and a language, and no browser code.
- `sdxc doctor` treats a `*.stories.tsx` file like a test: no layout rule applies to it, and what it
  imports counts as used.

## Implementation Plan

What Phase 1 set out to learn:

| Question                                       | Answer                                                                      |
| ---------------------------------------------- | --------------------------------------------------------------------------- |
| Does a component inside a package hydrate?     | Yes. `SaveBar` appears after a field changes                                |
| Is there one copy of Remix?                    | Yes. The story page imports `run` from the copy the app resolves            |
| Can tags be added to a page with its `<html>`? | Yes, with no change to the page                                             |
| Does reload on save feel quick?                | Yes. The page recovers from an error on its own as soon as the fix is saved |
| What does a `<Frame>` show?                    | A line naming the route it would load                                       |

### Phase 1: Prove the risky parts

**Priority:** High

Build the smallest server that shows a story by URL, with no browsing UI, against:

- **A tiny Remix app in the package's tests** that uses no `@sdxc/*` package. If it cannot use the
  tool, the tool is not generic.
- **r3-auth:** the address list (interactive), and the new client page (a full page: empty, refused,
  secret shown).
- **Uptime:** one component whose state is hard to reach, such as a monitor that is down.

It has to answer what the trials did not:

1. Does a component that ships inside a package hydrate? `@sdxc/ui/app/save-bar` names itself by its
   package path, not by its file.
2. Do the app and the tool load the same copy of Remix? Two copies would break hydration and context.
3. Does adding tags to a page that renders its own `<html>` work, with no change to the page?
4. Does reload on save feel quick in r3-auth?
5. What does a view that contains a Remix `<Frame>` show? The server has no route for the frame's
   content.

**Done when** all three apps show their stories with no change inside the package for any of them, and
the interactive ones respond to clicks.

**Stop and reconsider if** Uptime or the tiny app needs its own code path in the package, or question
1 or 2 has no clean answer.

### Phase 2: The browsing UI and the check

**Priority:** High

1. The sidebar, search, widths, the light and dark switch, links and forms, and error display.
2. `.config/stories.tsx` with `viewports` and `public`.
3. `sdxc-stories check`, with its report, `--json` and exit codes.
4. The `orphans` change in `sdxc doctor`.

### Phase 3: Use it, then publish

**Priority:** Medium

1. Write stories for r3-auth's hard screens, and move the matching UI checks out of its controller
   tests.
2. Move `getViewer()` in Uptime, and write stories for its components.
3. Run `sdxc-stories check` for both apps in this repository's CI.
4. Finish the package: README, license, root README row, a guide on sdxc.dev, then the first publish,
   which the user runs.

### Phase 4: Only if asked for

**Priority:** Low

`sdxc make story`, a screenshot command, editing props in the page, and accessibility checks with
[ADR-205](./ADR-205-accessibility-checks-for-remix-components.md), also proposed.

## Alternatives Considered

### 1. Stories matched to routes

The first draft of this ADR: create a router from the app's route contract, match each route to a set
of stories, and serve them at the app's real URLs.

**Rejected because**: it made the API heavy, with route matching, a query parameter to choose a state,
placeholder values for URL params, a second hostname and a page to catch form posts. A route is also
the wrong unit, since `/authorize` shows several views and a component has no route. The user chose to
give up real URLs.

### 2. Inside the app's dev server

A viewer the app mounts in its own Worker, as `/_emails` is.

**Rejected because**: each app would need code to mount it and to list its files. It would also start
the app's bindings, and tie the tool to each app's bundler.

### 3. Storybook

**Rejected because**: it would need a renderer written for `remix/component`. Stories would render in
the browser only, so server rendering and hydration, where Remix components can differ, would go
unseen.

### 4. Fake server answers as part of the tool

Let a story carry a `fetch` function or a list of MSW handlers, which the stories server answers with.

**Rejected because**: the user preferred no feature here. MSW already does this job and works in a
story unaided, while a second way to fake answers would be ours to design, document and keep.

### 5. Build it inside r3-auth first, and extract a package later

**Rejected because**: the tool has to work with any Remix app, and an app-local version would grow
around r3-auth. Phase 1 uses three apps instead.

### 6. A JSONC config file

**Rejected because**: the layout and the CSS need a module, so JSONC would be a second file holding
two optional settings.

## References

- [ADR-187: Package Command Lines](./ADR-187-package-command-lines.md)
- [ADR-205: Accessibility Checks for `remix/component` UI in Browser Tests](./ADR-205-accessibility-checks-for-remix-components.md)
- [ADR-219: Packages Depend on Scoped Remix Packages](./ADR-219-packages-depend-on-scoped-remix-packages.md)

## Current Progress

- [x] Phase 1: Prove the risky parts, except the Uptime component. `packages/ui` stood in for it as
      the third project
- [x] Phase 2: The browsing UI and the check
- [ ] Phase 3: Use it, then publish. Done: the first stories for r3-auth and `@sdxc/ui`, the check in
      CI, and the documentation. Left: Uptime, moving UI checks out of r3-auth's controller tests, and the
      first publish
- [ ] Phase 4: Only if asked for
