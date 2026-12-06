/**
 * The `services` native module: the entries `config.services` adds to every app's Services
 * menu arrive as `service` events with the selection, and a service with return types
 * waits for `reply()`, whose text replaces the selection in the app that sent it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, wrap } from "@sdxc/result";

import type { NativeError } from "./call.js";

import { call } from "./call.js";
import { on } from "./events.js";

/** A service run on another app's selection, as the `service` event carries it. */
export interface ServiceRequest {
	/** Names this run in `reply()`. */
	id: string;
	/** The key the service has in `config.services`. */
	service: string;
	/** Whether the app that ran it waits for `reply()`, because the service has return types. */
	returns: boolean;
	text?: string;
	/** A web link in the selection. */
	url?: string;
	/** Paths of the files selected in Finder. */
	files?: string[];
}

/** What a {@link handle} handler answers: replacement text, or nothing to leave the selection. */
export type ServiceResult = string | undefined | void;

/**
 * Answers the run `id`: `text` replaces the selection, and no text leaves it as it was.
 * Fails with `not-found` once the run timed out (25 seconds) or was already answered.
 */
export async function reply(id: string, text?: string): Promise<Result<void, NativeError>> {
	return call("services", "reply", text === undefined ? { id } : { id, text });
}

/** Ends the run `id` with `message`, which the app that ran it shows as the service's error. */
export async function fail(id: string, message: string): Promise<Result<void, NativeError>> {
	return call("services", "reply", { id, error: message });
}

/**
 * Runs `handler` for every run of the service `name` and replies with what it answers,
 * or fails the run with the message of an error it throws. Returns a function that stops it.
 *
 * @example services.handle("save-as-note", async ({ text }) => { await notes.create(text ?? ""); })
 */
export function handle(
	name: string,
	handler: (request: ServiceRequest) => ServiceResult | Promise<ServiceResult>,
): () => void {
	return on("service", (request) => {
		if (request.service !== name) return;
		void answer(request, handler);
	});
}

/** Runs `handler` once and sends its outcome, when the service waits for one. */
async function answer(
	request: ServiceRequest,
	handler: (request: ServiceRequest) => ServiceResult | Promise<ServiceResult>,
): Promise<void> {
	let outcome = await wrap(async () => handler(request));
	if (!request.returns) return;
	if (isFailure(outcome)) await fail(request.id, outcome.error.message);
	else await reply(request.id, outcome.data ?? undefined);
}
