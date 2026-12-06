/**
 * The live note count as server-sent events: one event right away and another after every
 * change to the notes, wherever it came from. The stream stays open until the page stops
 * reading it, which unsubscribes from the store.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createAction } from "remix/router";

import type { NoteStore } from "~/app/models/notes";

import routes from "~/routes/web";

/** What each event's `data` line holds: the note count and the revision that produced it. */
export interface NoteCountEvent {
	count: number;
	revision: number;
}

/** One server-sent event for `store`'s notes as they stand now. */
async function countEvent(store: NoteStore): Promise<Uint8Array> {
	let event: NoteCountEvent = { count: (await store.list()).length, revision: store.revision() };
	return new TextEncoder().encode(`data: ${JSON.stringify(event)}\n\n`);
}

/** A body that sends `store`'s count now and after each change, until it is cancelled. */
export function noteCountStream(store: NoteStore): ReadableStream<Uint8Array> {
	let stop = () => {};
	return new ReadableStream<Uint8Array>({
		async start(controller) {
			stop = store.subscribe(() => {
				void countEvent(store).then((chunk) => controller.enqueue(chunk));
			});
			controller.enqueue(await countEvent(store));
		},
		cancel() {
			stop();
		},
	});
}

/** GET /events/notes. */
export default createAction(
	routes.noteEvents,
	(ctx) =>
		new Response(noteCountStream(ctx.notes), {
			headers: { "content-type": "text/event-stream", "cache-control": "no-store" },
		}),
);
