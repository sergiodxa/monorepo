/**
 * Tests for reading the note event stream: each `data:` line holding the count and revision
 * is an event, anything else is skipped, and leaving the page ends the stream quietly.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test, vi } from "vitest";

import { parseCountEvents, readEvents } from "~/resources/components/note-count";

/**
 * A body that sends one event and stays open, as the server's does between changes, and
 * rejects a cancel the way WebKit does once the page's fetch is aborted.
 */
function openStream() {
	return new ReadableStream<Uint8Array>({
		start(controller) {
			controller.enqueue(new TextEncoder().encode('data: {"count":1,"revision":1}\n\n'));
		},
		cancel() {
			return Promise.reject(new Error("Fetch is aborted"));
		},
	});
}

test("reads every well-formed event and skips the rest", () => {
	let text = [
		'data: {"count":2,"revision":5}',
		"",
		": a comment",
		"data: not json",
		'data: {"count":"3"}',
		'data: {"count":3,"revision":6}',
	].join("\n");

	expect(parseCountEvents(text)).toEqual([
		{ count: 2, revision: 5 },
		{ count: 3, revision: 6 },
	]);
});

test("an abort ends the stream without an unhandled rejection", async () => {
	let controller = new AbortController();
	let events: unknown[] = [];
	let reading = readEvents(openStream(), controller.signal, (event) => events.push(event));
	await vi.waitFor(() => expect(events).toEqual([{ count: 1, revision: 1 }]));
	controller.abort();

	await expect(reading).resolves.toBeUndefined();
	await new Promise((resolve) => setTimeout(resolve, 20));
});
