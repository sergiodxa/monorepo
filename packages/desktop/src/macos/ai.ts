/**
 * Apple's on-device language model, through the Foundation Models framework: text, JSON
 * that matches a schema, streamed text and sessions that remember earlier turns. Prompts
 * never leave the Mac; it needs macOS 26 and Apple Intelligence turned on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";

import { call, NativeError } from "./call.js";
import { on } from "./events.js";

/** Why the model cannot answer on this Mac. */
export type UnavailableReason =
	| "unsupported-os"
	| "device-not-eligible"
	| "apple-intelligence-not-enabled"
	| "model-not-ready";

/** Whether the model can answer now, and why not when it cannot. */
export type Availability =
	| { available: true; reason: null }
	| { available: false; reason: UnavailableReason };

/** How the model answers one prompt. */
export interface GenerateOptions {
	/** Continues a session from `createSession`, which keeps the earlier turns as context. */
	session?: string;
	/** Who the model is and how it answers, for a call outside a session. */
	instructions?: string;
	/** From 0, the most predictable, to 2; the framework's own default when left out. */
	temperature?: number;
	/** Cuts the answer off after this many tokens. */
	maximumTokens?: number;
}

/**
 * A JSON Schema the answer must match: `object` with `properties` and `required`, `array`
 * with `items`, `minItems` and `maxItems`, `string` (with `enum`), `number`, `integer` and
 * `boolean`, each with an optional `description` that guides the model.
 */
export interface JSONSchema {
	type?: "object" | "array" | "string" | "number" | "integer" | "boolean";
	description?: string;
	properties?: Record<string, JSONSchema>;
	required?: string[];
	items?: JSONSchema;
	minItems?: number;
	maxItems?: number;
	enum?: string[];
}

/** One `ai` event: new text while a stream runs, then a last event with `done: true`. */
export type AIStreamEvent =
	| { id: string; delta: string; text: string; done: false }
	| { id: string; text: string; done: true; error?: { code: string; message: string } };

/** Whether the model can answer, without asking it anything. */
export async function availability(): Promise<Result<Availability, NativeError>> {
	return call<Availability>("ai", "availability");
}

/**
 * The model's answer to `prompt`. Fails with `unsupported` below macOS 26 or on a Mac that
 * cannot run Apple Intelligence, `not-ready` while it is off or downloading, `refused` when
 * the guardrails decline, and `too-long` past the context window.
 */
export async function generate(
	prompt: string,
	options: GenerateOptions = {},
): Promise<Result<string, NativeError>> {
	return call<string>("ai", "generate", { prompt, ...options });
}

/**
 * An answer shaped by `schema`, parsed from the model's JSON; generation is constrained to
 * the schema, so the value matches it. Validate it before trusting it as a record anyway.
 *
 * @template Value What the schema describes.
 */
export async function generateObject<Value = unknown>(
	prompt: string,
	schema: JSONSchema,
	options: GenerateOptions = {},
): Promise<Result<Value, NativeError>> {
	return call<Value>("ai", "generateObject", { prompt, schema, ...options });
}

/**
 * The answer as a stream of text pieces, ready for `new Response(stream)` once encoded.
 * Cancelling the stream stops the model; a failure mid-answer errors it with a `NativeError`.
 */
export async function stream(
	prompt: string,
	options: GenerateOptions = {},
): Promise<Result<ReadableStream<string>, NativeError>> {
	let early: AIStreamEvent[] = [];
	let deliver: (event: AIStreamEvent) => void = (event) => early.push(event);
	let stop = on("ai", (event) => deliver(event));
	let started = await call<string>("ai", "stream", { prompt, ...options });
	if (isFailure(started)) {
		stop();
		return started;
	}
	let id = started.data;
	return success(
		new ReadableStream<string>({
			start(controller) {
				deliver = (event) => {
					if (event.id !== id) return;
					if (!event.done) return controller.enqueue(event.delta);
					stop();
					if (event.error === undefined) return controller.close();
					controller.error(new NativeError(event.error.code, event.error.message));
				};
				for (let event of early) deliver(event);
				early = [];
			},
			async cancel() {
				stop();
				await call("ai", "cancel", { id });
			},
		}),
	);
}

/** Starts a conversation whose later prompts see the earlier turns, and answers its id. */
export async function createSession(
	options: { instructions?: string } = {},
): Promise<Result<string, NativeError>> {
	return call<string>("ai", "createSession", { ...options });
}

/** Forgets a session and its turns. */
export async function closeSession(id: string): Promise<Result<void, NativeError>> {
	return call("ai", "closeSession", { id });
}

/**
 * Reads a whole stream into one string, settling with the stream's `NativeError` when the
 * model failed mid-answer.
 */
export async function readAll(
	source: ReadableStream<string>,
): Promise<Result<string, NativeError>> {
	let text = "";
	let reader = source.getReader();
	try {
		for (;;) {
			let { done, value } = await reader.read();
			if (done) return success(text);
			text += value;
		}
	} catch (error) {
		if (error instanceof NativeError) return failure(error);
		return failure(
			new NativeError("failed", error instanceof Error ? error.message : String(error)),
		);
	}
}
