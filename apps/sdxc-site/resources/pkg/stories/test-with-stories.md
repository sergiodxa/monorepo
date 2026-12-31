---
title: Test with stories
description: Render the states you already look at in your tests, and fail CI when one of them stops rendering.
section:
    title: Stories
    order: 9.1
order: 4
lastUpdated: 2026-12-31
outcomes:
    - "How to fail CI when a story stops rendering"
    - "How to take pictures of a story, or let a coding agent do it"
    - "How to assert on a story in a browser test"
    - "What still needs a controller test"
---

A story already holds the props for a state worth checking. Reuse it in a test instead of writing
them again, and let [`@sdxc/stories`](/pkg/stories) check that every story still renders.

```bash
npm add -D @sdxc/stories @sdxc/kit vitest
```

## Check every story in CI

```bash
sdxc pkg stories check
```

This renders each story once and compiles the browser code of its interactive components. It needs no
browser and starts no server. It tries every story, lists each one that failed and why, and exits
with `1` when any did. Add `--json` to read the report from a script.

## Take a picture of a story

```bash
sdxc pkg stories screenshot resources/components/invoice-list.tsx --width xs,1280 --scheme both
```

This writes a picture of each story of that view, on a phone and on a desktop, in light and in dark,
and prints where each one is. It uses the Chrome, Chromium or Edge you have and needs no server
running. Name one story as `resources/components/invoice-list/overdue`, pass a folder for all of its
stories, or pass nothing for every story in the app.

Other options draw the story as another reader would see it:

| Option                                                         | Shows the story                      |
| -------------------------------------------------------------- | ------------------------------------ |
| `--dir rtl`                                                    | right to left                        |
| `--text-size 200`                                              | with the browser's text twice as big |
| `--touch`                                                      | on a touch screen, with no hover     |
| `--more-contrast`, `--reduced-transparency`, `--forced-colors` | with those system settings on        |
| `--print`                                                      | with its print styles                |

A coding agent can look at its own change this way. Tell it so in your `AGENTS.md`:

```text
After changing a view, run `sdxc pkg stories screenshot <path of the view> --scheme both` and look at
the pictures it prints.
```

An error or a warning the page logged is printed under its picture.

## Assert on one story

A story file is a plain module, so a test imports it. In a
[browser test](https://vitest.dev/guide/browser/), mount the story and check what the reader sees:

```tsx {% title="resources/components/invoice-list.browser.test.tsx" %}
import { render } from "remix/component/test";
import { expect, onTestFinished, test } from "vitest";
import { page } from "vitest/browser";

import stories from "~/resources/components/invoice-list.stories";

test("marks an overdue invoice", async () => {
	let { cleanup } = render(stories.overdue());
	onTestFinished(cleanup);

	await expect.element(page.getByText("Overdue")).toBeVisible();
});
```

A misspelled story name is a type error, because `satisfies Stories` keeps the names you wrote.

## Know what a story leaves out

| To check                                 | Use                                 |
| ---------------------------------------- | ----------------------------------- |
| That every story still renders           | `sdxc pkg stories check`            |
| What a change looks like                 | `sdxc pkg stories screenshot`       |
| A component's behavior or layout         | its story, mounted in a browser     |
| What the app saves, refuses or redirects | a test that goes through the router |

> [!NOTE]
> A story never runs a controller, so it cannot prove your app reaches that state.

## Where to go next

- [Test your app](/docs/operations-and-testing/test-your-app) — cover the controllers behind these
  views.
- [Generate believable test data](/docs/operations-and-testing/test-data) — sample props with long
  names, accents and forty rows.
