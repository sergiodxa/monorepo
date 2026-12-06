/**
 * The `intents` native module: the App Intents `config.intents` declares run from
 * Shortcuts, Siri and Spotlight as `intent` events, and `reply()` answers each one with
 * the text Shortcuts passes on as the action's result and Siri reads out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, wrap } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";
import { on } from "./events.js";

/** A parameter value: dates as ISO 8601 strings, an optional one left empty as `null`. */
export type IntentValue = string | number | boolean | null;

/** An intent run, as the `intent` event carries it. */
export interface IntentRequest {
	/** Names this run in `reply()`. */
	id: string;
	/** The key the intent has in `config.intents`. */
	intent: string;
	parameters: Record<string, IntentValue>;
}

/** What a {@link handle} handler answers: the result text, or nothing for an empty result. */
export type IntentResult = string | undefined | void;

/**
 * Answers the run `id` with `text` as its result. Fails with `not-found` once the run
 * timed out (25 seconds, after which Shortcuts reports it failed) or was already answered.
 */
export async function reply(id: string, text?: string): Promise<Result<void, NativeError>> {
	return call("intents", "reply", text === undefined ? { id } : { id, text });
}

/** Ends the run `id` as failed; Shortcuts and Siri show `message`. */
export async function fail(id: string, message: string): Promise<Result<void, NativeError>> {
	return call("intents", "reply", { id, error: message });
}

/**
 * Runs `handler` for every run of the intent `name` and replies with what it answers, or
 * fails the run with the message of an error it throws. Returns a function that stops it.
 *
 * @example intents.handle("add-note", async ({ text }) => { await notes.create(String(text)); return "Added"; })
 */
export function handle(
	name: string,
	handler: (
		parameters: Record<string, IntentValue>,
		request: IntentRequest,
	) => IntentResult | Promise<IntentResult>,
): () => void {
	return on("intent", (request) => {
		if (request.intent !== name) return;
		void answer(request, handler);
	});
}

/** Runs `handler` once and sends its outcome. */
async function answer(
	request: IntentRequest,
	handler: (
		parameters: Record<string, IntentValue>,
		request: IntentRequest,
	) => IntentResult | Promise<IntentResult>,
): Promise<void> {
	let outcome = await wrap(async () => handler(request.parameters, request));
	if (isFailure(outcome)) await fail(request.id, outcome.error.message);
	else await reply(request.id, outcome.data ?? undefined);
}
