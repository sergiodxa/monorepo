/**
 * Apple's on-device language model, through the Foundation Models framework: text, JSON
 * that matches a schema, streamed text and sessions that remember earlier turns. Prompts
 * never leave the Mac; it needs macOS 26 and Apple Intelligence turned on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { isFailure, success } from "@sdxc/result";

import { call, NativeError } from "./call.js";
import { on } from "./events.js";

/** How the model answers one prompt. */
export interface GenerateOptions {
	/** From 0, the most predictable, to 2; the framework's own default when left out. */
	temperature?: number;
	/** Cuts the answer off after this many tokens. */
	maxTokens?: number;
	/** Stops the model when it aborts; pass `request.signal` so a closed page stops it too. */
	signal?: AbortSignal;
}

/** How the model answers a prompt outside a session. */
export interface PromptOptions extends GenerateOptions {
	/** Who the model is and how it answers. */
	instructions?: string;
}

/** A conversation's setup; its signal decides how long the model keeps the turns. */
export interface SessionOptions {
	/** Who the model is and how it answers, for every turn. */
	instructions?: string;
	/**
	 * Forgets the session when it aborts and stops any answer still running, so a session
	 * lives exactly as long as the page, window or request that owns it.
	 */
	signal: AbortSignal;
}

/** A conversation whose prompts see the earlier turns; one prompt answers at a time. */
export interface Session {
	/** The model's answer to `prompt`, after the earlier turns. */
	generate(prompt: string, options?: GenerateOptions): Promise<Result<string, NativeError>>;
	/** An answer shaped by `schema`, after the earlier turns. */
	generateObject<Value = unknown>(
		prompt: string,
		schema: JSONSchema,
		options?: GenerateOptions,
	): Promise<Result<Value, NativeError>>;
	/** The answer as a stream of text pieces, after the earlier turns. */
	stream(
		prompt: string,
		options?: GenerateOptions,
	): Promise<Result<ReadableStream<string>, NativeError>>;
	/**
	 * Loads the model ahead of the first prompt, so the answer starts sooner; call it when
	 * the person is about to ask, such as when they focus the prompt field.
	 */
	prewarm(): Promise<Result<void, NativeError>>;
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

/**
 * Answers `true` when the model can answer now, without asking it anything. Otherwise it
 * fails with the reason: `unsupported` below macOS 26 or on a Mac that cannot run Apple
 * Intelligence, `unavailable` while Apple Intelligence is off, `not-ready` while it downloads.
 */
export async function available(): Promise<Result<boolean, NativeError>> {
	return call<boolean>("ai", "available");
}

/**
 * The model's answer to `prompt`. Fails with the codes `available` fails with, `refused`
 * when the guardrails decline, `too-long` past the context window, `busy` while the model
 * answers too many prompts, and `aborted` when `signal` aborts first.
 */
export async function generate(
	prompt: string,
	options: PromptOptions = {},
): Promise<Result<string, NativeError>> {
	return ask<string>("generate", { prompt }, options);
}

/**
 * An answer shaped by `schema`, parsed from the model's JSON; generation is constrained to
 * the schema, so the value matches it. A schema the model cannot follow fails with `invalid`.
 *
 * @template Value What the schema describes.
 */
export async function generateObject<Value = unknown>(
	prompt: string,
	schema: JSONSchema,
	options: PromptOptions = {},
): Promise<Result<Value, NativeError>> {
	return ask<Value>("generateObject", { prompt, schema }, options);
}

/**
 * The answer as a stream of text pieces, ready for `new Response(stream)` once encoded.
 * Aborting `signal` or cancelling the stream stops the model and ends the stream; a failure
 * mid-answer errors it with a `NativeError`.
 */
export async function stream(
	prompt: string,
	options: PromptOptions = {},
): Promise<Result<ReadableStream<string>, NativeError>> {
	return streamAnswer({ prompt }, options);
}

/**
 * Starts a conversation whose later prompts see the earlier turns. It lasts until
 * `options.signal` aborts, which also stops whatever it is answering.
 *
 * @example let chat = await ai.createSession({ instructions: "You edit notes.", signal });
 */
export async function createSession(
	options: SessionOptions,
): Promise<Result<Session, NativeError>> {
	let { signal, ...args } = options;
	let created = await call<string>("ai", "createSession", args, { signal, ongoing: true });
	if (isFailure(created)) return created;
	let session = created.data;
	let within = (options: GenerateOptions = {}): GenerateOptions => ({
		...options,
		signal: options.signal === undefined ? signal : either(signal, options.signal),
	});
	return success({
		generate: (prompt, options) => ask<string>("generate", { prompt, session }, within(options)),
		generateObject: <Value>(prompt: string, schema: JSONSchema, options?: GenerateOptions) =>
			ask<Value>("generateObject", { prompt, schema, session }, within(options)),
		stream: (prompt, options) => streamAnswer({ prompt, session }, within(options)),
		prewarm: () => call("ai", "prewarm", { session }, { signal }),
	});
}

/** Sends `method` with its options beside `args`, and the signal as the call's own. */
async function ask<Value>(
	method: string,
	args: Record<string, unknown>,
	options: PromptOptions,
): Promise<Result<Value, NativeError>> {
	let { signal, ...rest } = options;
	return call<Value>("ai", method, { ...args, ...rest }, { signal });
}

/**
 * Starts a streamed answer and reads its `ai` events into a stream, keeping events that
 * arrive before Swift's reply; the stream ends, and Swift stops, once it finishes or aborts.
 */
async function streamAnswer(
	args: Record<string, unknown>,
	options: PromptOptions,
): Promise<Result<ReadableStream<string>, NativeError>> {
	let { signal, ...rest } = options;
	let ended = new AbortController();
	let combined = signal === undefined ? ended.signal : either(signal, ended.signal);
	let early: AIStreamEvent[] = [];
	let deliver: (event: AIStreamEvent) => void = (event) => early.push(event);
	on("ai", (event) => deliver(event), { signal: combined });
	let started = await call<string>(
		"ai",
		"stream",
		{ ...args, ...rest },
		{ signal: combined, ongoing: true },
	);
	if (isFailure(started)) {
		ended.abort();
		return started;
	}
	let id = started.data;
	let open = true;
	return success(
		new ReadableStream<string>({
			start(controller) {
				let finish = (error?: NativeError) => {
					if (!open) return;
					open = false;
					ended.abort();
					if (error === undefined) controller.close();
					else controller.error(error);
				};
				deliver = (event) => {
					if (event.id !== id || !open) return;
					if (!event.done) return controller.enqueue(event.delta);
					if (event.error === undefined) return finish();
					finish(new NativeError(event.error.code, event.error.message));
				};
				combined.addEventListener("abort", () => finish(), { once: true });
				for (let event of early) deliver(event);
				early = [];
			},
			cancel() {
				open = false;
				ended.abort();
			},
		}),
	);
}

/**
 * Aborts with the reason of whichever of `signals` aborts first, built from a controller so
 * it runs on the WebKit of every supported macOS; its listeners go once it aborts.
 */
function either(...signals: AbortSignal[]): AbortSignal {
	let controller = new AbortController();
	for (let signal of signals) {
		if (signal.aborted) {
			controller.abort(signal.reason);
			return controller.signal;
		}
		signal.addEventListener("abort", () => controller.abort(signal.reason), {
			once: true,
			signal: controller.signal,
		});
	}
	return controller.signal;
}
