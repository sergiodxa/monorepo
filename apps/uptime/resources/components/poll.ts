/**
 * Asks a JSON route the same question until its answer is the one a page waits for. Shared by
 * every island waiting on work that finishes elsewhere, such as a queued check or a webhook.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Schema } from "remix/data-schema";

import * as s from "remix/data-schema";

/** How long to wait between polls. */
const POLL_INTERVAL_MS = 2000;

/** How long to keep polling before giving up, generous because giving up only means silence. */
export const POLL_TIMEOUT_MS = 45_000;

/** Resolves after `ms`, or as soon as `signal` aborts, whichever comes first. */
function delay(ms: number, signal: AbortSignal): Promise<void> {
	return new Promise((resolve) => {
		let timer = setTimeout(resolve, ms);
		signal.addEventListener("abort", () => {
			clearTimeout(timer);
			resolve();
		});
	});
}

/**
 * Polls `url` until `isDone` accepts an answer, and returns that answer. Returns `undefined` on
 * timeout, abort or an unusable response, which all read as "say nothing."
 *
 * @param url - The JSON route to ask, with the visitor's session.
 * @param schema - What the route answers.
 * @param isDone - Whether an answer ends the wait.
 */
export async function poll<output>(
	url: string,
	schema: Schema<unknown, output>,
	isDone: (answer: output) => boolean,
	signal: AbortSignal,
): Promise<output | undefined> {
	let deadline = Date.now() + POLL_TIMEOUT_MS;

	while (Date.now() < deadline && !signal.aborted) {
		await delay(POLL_INTERVAL_MS, signal);
		if (signal.aborted) return undefined;

		try {
			let response = await fetch(url, {
				credentials: "same-origin",
				headers: { accept: "application/json" },
				signal,
			});
			if (!response.ok) return undefined;

			let answer = s.parse(schema, await response.json());
			if (isDone(answer)) return answer;
		} catch {
			return undefined;
		}
	}

	return undefined;
}
