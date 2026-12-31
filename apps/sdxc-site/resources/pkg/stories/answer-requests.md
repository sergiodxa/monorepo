---
title: Answer a component's requests
description: Show what a component does with each answer from your server, by starting MSW inside one story.
section:
    title: Stories
    order: 9.1
order: 3
lastUpdated: 2026-12-31
outcomes:
    - "How to answer a component's request from inside a story"
    - "Why the answer belongs to one story"
    - "Where MSW inside a story reaches its limits"
---

Some components call your server after they load, like a username field that checks whether a name is
free. Your routes do not run in [`@sdxc/stories`](/pkg/stories), so that request gets a 404. To see
the field say "Taken", let the story answer with [MSW](https://mswjs.io).

```bash
npm add -D @sdxc/stories @sdxc/cli @remix-run/data-schema msw
npx msw init public
```

The second command writes MSW's service worker to `public/`, which the stories server serves.

## Start MSW from a component

Write a small interactive component that starts MSW in the browser and draws nothing:

```tsx {% title="resources/components/username-taken.mock.tsx" %}
import { clientEntry } from "remix/component";

export const UsernameTaken = clientEntry(import.meta.url, function UsernameTaken() {
	if (typeof document !== "undefined") void start();
	return () => null;
});

async function start() {
	let { http, HttpResponse } = await import("msw");
	let { setupWorker } = await import("msw/browser");
	let taken = http.get("/account/username", () => {
		return HttpResponse.json({ available: false });
	});
	await setupWorker(taken).start({ onUnhandledRequest: "bypass" });
}
```

## Render it in the story that needs it

```tsx {% title="resources/components/username-field.stories.tsx" %}
import type { Stories } from "@sdxc/stories";

import { UsernameField } from "~/resources/components/username-field";
import { UsernameTaken } from "~/resources/components/username-taken.mock";

export default {
	empty: () => <UsernameField checkHref="/account/username" />,
	taken: () => (
		<>
			<UsernameTaken />
			<UsernameField checkHref="/account/username" />
		</>
	),
} satisfies Stories;
```

Open `taken` and type a name: the field says it is taken. The same field in `empty` still gets a 404,
which shows how it copes when the check fails.

> [!WARNING]
> MSW starts after the page loads, so a request made during load can go out first. Two stories open
> in two tabs share one service worker, and can get each other's answers.

> [!IMPORTANT]
> `public/mockServiceWorker.js` is deployed with your app unless your build leaves it out.

## Where to go next

- [Test with stories](/pkg/stories/guides/test-with-stories) — render the same states in a test.
- [Test Workers apps](/docs/operations-and-testing/testing) — MSW for the requests your server makes.
