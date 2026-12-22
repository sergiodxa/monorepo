---
title: Load content as readers reach it
description: Defer a list's next page until the reader scrolls near it and a dialog's content until it opens, and keep plain links for browsers running no script.
section:
    title: Interface
    order: 4.5
order: 3
lastUpdated: 2026-12-21
outcomes:
    - "How to load a list's next page as the reader scrolls with Remix's `<Frame>`"
    - "How to load a dialog's content only when it opens"
    - "How to keep plain links working for browsers running no script"
---

This guide builds a job board. The list of postings continues as the reader scrolls, and each
posting's details are fetched the first time they are opened.
Both start as a plain link, and a browser running no script follows the link instead.

## Start from a link

A Remix `Frame` with `loading="lazy"` takes the address to fetch as `src` and what to show until
then as `fallback`. The server renders only the fallback, so make it the link that reaches the same
content as a page of its own:

```tsx {% title="resources/views/jobs.tsx" %}
import { Frame } from "remix/component";

<Frame
	src="/jobs?page=2&frame"
	loading="lazy"
	fallback={
		<p>
			<a href="/jobs?page=2">Older postings</a>
		</p>
	}
/>;
```

The link stays put until the postings replace it. The browser watches the elements of the fallback,
so give it at least one: a fallback of only text loads at once.

## Answer the frame with a fragment

The route answers `src` with the piece that goes inside the frame: no doctype, no `<html>`, no
layout. Mark a frame's address with a parameter of its own, `frame` here, so the page and its
fragment are two URLs and a cache keyed by URL never serves one in place of the other:

```typescript {% title="app/services/frame.ts" %}
export const FRAME_PARAM = "frame";

export function isFrameRequest(url: URL) {
	return url.searchParams.has(FRAME_PARAM);
}

export function frameOf(href: string) {
	return `${href}${href.includes("?") ? "&" : "?"}${FRAME_PARAM}`;
}
```

The list's action renders the whole page for a visit and only the rows for a frame:

```tsx {% title="app/http/controllers/jobs/index.tsx" %}
import { createAction } from "remix/router";

import Jobs from "~/app/models/job";
import { isFrameRequest } from "~/app/services/frame";
import { JobList, JobsPage } from "~/resources/views/jobs";
import routes from "~/routes/web";

export default createAction(routes.jobs.index, async (ctx) => {
	let page = await Jobs.page(ctx.db, ctx.url);

	if (isFrameRequest(ctx.url)) return ctx.render(<JobList page={page} />);

	return ctx.render(<JobsPage page={page} />);
});
```

`Jobs.page` is your own model. It reads the page from the query, as
[Paginate lists](/docs/http-apis/paginate-lists) shows, and answers the rows with the address
of this page and of the pages either side of it:

```typescript {% title="app/models/job.ts" %}
export interface JobPage {
	url: string;
	newer: string | null;
	older: string | null;
	rows: { id: string; title: string; company: string }[];
}
```

A fragment can hold frames of its own, which is what lets the list below go on for as many pages
as there are.

## Load the next page as the reader scrolls

The frame loads once it is within one screen of the viewport. Put one after
the rows, and since the fragment it fetches ends with a frame of its own, the list continues
page after page:

```tsx {% title="resources/views/jobs.tsx" %}
import type { Handle } from "remix/component";

import { Frame } from "remix/component";

import type { JobPage } from "~/app/models/job";

import { frameOf } from "~/app/services/frame";

export function JobList(handle: Handle<{ page: JobPage }>) {
	return () => {
		let { page } = handle.props;
		return (
			<div>
				<ol>
					{page.rows.map((job) => (
						<li key={job.id}>
							<a href={`/jobs/${job.id}`}>{job.title}</a> at{" "}
							{job.company}
						</li>
					))}
				</ol>

				{page.older && (
					<Frame
						src={frameOf(page.older)}
						loading="lazy"
						fallback={
							<p>
								<a href={page.older}>Older postings</a>
							</p>
						}
					/>
				)}
			</div>
		);
	};
}
```

The distance is measured from the window. In a list inside an element with its own scrollbar, the
frame loads as the link comes into view.

## Load a posting when it opens

A posting's full text is long, and most readers open few of them. Nothing inside a closed
`<details>`, `<dialog>` or `[popover]` is on screen, so a lazy frame in there waits until the reader
opens it:

```tsx {% title="resources/views/job-row.tsx" %}
import type { Handle } from "remix/component";

import { Frame } from "remix/component";

import { frameOf } from "~/app/services/frame";

interface Props {
	job: { id: string; title: string };
}

export function JobRow(handle: Handle<Props>) {
	return () => {
		let { job } = handle.props;
		let href = `/jobs/${job.id}`;

		return (
			<li>
				<details>
					<summary>{job.title}</summary>
					<Frame
						src={frameOf(href)}
						loading="lazy"
						fallback={
							<p>
								<a href={href}>Read the full posting</a>
							</p>
						}
					/>
				</details>
			</li>
		);
	};
}
```

The posting's route answers the frame the same way the list does, with
`isFrameRequest(ctx.url)` choosing the fragment over the page.

## Test it

A route test asks for the frame's address and checks that what comes back is a piece and not a
page, and that the page defers the rest behind a link:

```tsx {% title="app/http/controllers/jobs/index.test.tsx" %}
import { expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";

let router = createWebRouter();

function get(path: string) {
	return router.fetch(new Request(new URL(path, "https://app.com")));
}

test("defers the older page behind the link a scriptless browser follows", async () => {
	let body = await (await get("/jobs")).text();

	expect(body).toContain('<a href="/jobs?page=2">Older postings</a>');
	expect(body.match(/<ol/g)).toHaveLength(1);
});

test("answers a frame with the rows alone", async () => {
	let response = await get("/jobs?page=2&frame");
	let body = await response.text();

	expect(response.headers.get("Content-Type")).toContain("text/html");
	expect(body).not.toContain("<!DOCTYPE");
	expect(body).not.toContain("<html");
	expect(body).toContain("<ol");
});
```

## Where to go next

- [Build the interface with remix/component](/docs/building-remix-apps/interface-with-remix-ui)
  — dialogs, invoker commands and the islands this one sits beside.
- [Paginate lists](/docs/http-apis/paginate-lists) — the page parameters and the older and
  newer addresses each frame is given.
