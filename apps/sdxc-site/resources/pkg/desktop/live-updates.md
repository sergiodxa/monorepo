---
title: Live updates
description: Stream a response to the window as it is written, for server-sent events and streamed HTML, and accept a page's WebSocket in a route with upgradeWebSocket.
section:
    title: Desktop apps
    order: 4.8
order: 9
lastUpdated: 2026-12-06
outcomes:
    - "How a streamed response body reaches the window chunk by chunk"
    - "How a route accepts a page's WebSocket with the same middleware and cookies as any request"
    - "When to choose server-sent events over a socket"
---

When a note is added from the menu bar, a Shortcut or another window, every open page should show
it. The window's server streams like any other: a response body still being written reaches the
page as it is written, and a page's WebSocket reaches the route matching its URL. Both run through
the app's loopback server, so `EventSource` and `WebSocket` work in the page as they do on the web.

```bash
npm add @sdxc/desktop @sdxc/result remix
```

## Stream server-sent events

Both routes in this guide are plain `GET` routes:

```typescript {% title="routes/web.ts" %}
import { form, get, route } from "remix/routes";

export default route({
	home: form("/"),
	noteEvents: get("/notes/events"),
	echo: get("/echo"),
});
```

Return a `ReadableStream` body and the page receives the head and the bytes ready so far, then each
later chunk as it is written:

```typescript {% title="app/services/note-events.ts" %}
export interface CountSource {
	count(): Promise<number>;
	subscribe(listener: () => void): () => void;
}

function event(count: number): Uint8Array {
	return new TextEncoder().encode(`data: ${JSON.stringify({ count })}\n\n`);
}

export function countStream(source: CountSource): ReadableStream<Uint8Array> {
	let stop = () => {};
	return new ReadableStream<Uint8Array>({
		async start(controller) {
			controller.enqueue(event(await source.count()));
			stop = source.subscribe(async () =>
				controller.enqueue(event(await source.count())),
			);
		},
		cancel() {
			stop();
		},
	});
}
```

```typescript {% title="app/http/controllers/note-events.ts" %}
import { createAction } from "remix/router";

import { notes } from "~/app/models/notes";
import { countStream } from "~/app/services/note-events";
import routes from "~/routes/web";

export default createAction(
	routes.noteEvents,
	() =>
		new Response(countStream(notes), {
			headers: {
				"content-type": "text/event-stream",
				"cache-control": "no-store",
			},
		}),
);
```

A page reads it with `EventSource` or `fetch()`. When the page stops reading, by closing the
`EventSource` or leaving the page, the stream is cancelled and `cancel()` unsubscribes. A body that
is already complete, such as a string, still arrives in one trip, and streamed HTML arrives
incrementally the same way.

## Accept a WebSocket

A page opens a socket on a relative URL as usual. `upgradeWebSocket(request)` accepts it in the
route that matched, after the same middleware and with the same cookies as any request:

```typescript {% title="app/http/controllers/echo.ts" %}
import { upgradeWebSocket } from "@sdxc/desktop";
import { isFailure } from "@sdxc/result";
import { createAction } from "remix/router";

import routes from "~/routes/web";

export default createAction(routes.echo, (ctx) => {
	let upgrade = upgradeWebSocket(ctx.request);
	if (isFailure(upgrade))
		return new Response("Open this path with a WebSocket.", { status: 426 });
	let { socket, response } = upgrade.data;
	socket.send("Welcome");
	socket.addEventListener("message", (event) => {
		if (typeof event.data === "string") socket.send(event.data.toUpperCase());
	});
	return response;
});
```

```typescript {% title="resources/components/echo-console.tsx" %}
let output = document.querySelector("output");
let socket = new WebSocket("/echo");
socket.addEventListener("open", () => socket.send("hello"));
socket.addEventListener("message", (event) => {
	if (output) output.textContent = String(event.data);
});
```

The server's socket has the standard `send`, `close`, `readyState` and `open`, `message`, `close`
and `error` events, and a binary frame arrives as an `ArrayBuffer`. Frames sent before the page
receives `open` are kept and sent in order. `upgradeWebSocket(request, { protocol })` answers one
of the subprotocols the page asked for.

> [!NOTE]
> Return `response` from the route to accept the socket. Any other response, or one with a status
> of 300 or above, refuses the upgrade, and the page sees `error` and a `close` with code 1006. A
> page's sockets close when the page is left.

## Choose between them

Server-sent events fit a page that only listens, like a live count: a plain route, one direction,
and the stream ends when the page goes away. A WebSocket fits a page that also talks back, like a
chat or a collaborative editor.

## Test the stream

The stream is plain web streams, so a test reads its events from a source it controls:

```typescript {% title="app/services/note-events.test.ts" %}
import { expect, test } from "vitest";

import { countStream } from "~/app/services/note-events";

test("sends the count, then every change", async () => {
	let count = 1;
	let changed = () => {};
	let stream = countStream({
		count: async () => count,
		subscribe(listener) {
			changed = listener;
			return () => {};
		},
	});
	let reader = stream.pipeThrough(new TextDecoderStream()).getReader();

	expect((await reader.read()).value).toBe('data: {"count":1}\n\n');
	count = 2;
	changed();
	expect((await reader.read()).value).toBe('data: {"count":2}\n\n');
	await reader.cancel();
});
```

## Where to go next

- [Windows and tabs](/pkg/desktop/guides/windows-and-tabs) — the windows a live page keeps in
  step.
- [Widgets](/pkg/desktop/guides/widgets) — the same count on the desktop.
- [`@sdxc/desktop`](/pkg/desktop) — `upgradeWebSocket` and the socket's API.
