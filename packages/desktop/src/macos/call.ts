/**
 * The channel from the server bundle to Swift. A call names a module and a method,
 * Swift answers through `WKScriptMessageHandlerWithReply`, and the promise settles
 * with a `Result`, so a refused permission or a missing item is a value to branch on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, isFailure, success } from "@sdxc/result";
import { generateUUID } from "@sdxc/uuid/v4";

/** The message handler name both sides use. */
export const MESSAGE_HANDLER = "desktop";

/**
 * The codes every module shares, each meaning the same thing wherever it appears; a
 * module adds its own only for a failure none of these names. `aborted` is the caller's
 * `AbortSignal`, `cancelled` the person dismissing a prompt or sheet.
 *
 * - `unavailable`: outside the app, or the feature is off on this Mac
 * - `unsupported`: this macOS version or hardware lacks the feature
 * - `undeclared`: the app's config does not declare the permission or capability
 * - `denied`: the person or the system refused a permission
 * - `invalid`: the arguments are wrong
 * - `not-found`, `busy`, `timeout`, `failed`: the item is missing, in use, too slow, or the work failed
 * - `unknown-module`, `unknown-method`, `bridge`: the call never reached a method
 */
export type NativeErrorCode =
	| "unavailable"
	| "unsupported"
	| "undeclared"
	| "denied"
	| "invalid"
	| "not-found"
	| "busy"
	| "timeout"
	| "aborted"
	| "cancelled"
	| "failed"
	| "unknown-module"
	| "unknown-method"
	| "bridge"
	| (string & {});

/** Why Swift refused a call. `code` is stable across releases; `message` is for people. */
export class NativeError extends Error {
	override name = "NativeError";

	/** One of the shared {@link NativeErrorCode}s, or a module's own. */
	code: NativeErrorCode;

	constructor(code: NativeErrorCode, message: string) {
		super(message);
		this.code = code;
	}
}

/** The message Swift receives. */
export interface NativeMessage {
	module: string;
	method: string;
	args: Record<string, unknown>;
	/** The page view whose request the server is handling, so the call acts on that view. */
	view?: string;
}

/** The reply Swift sends back for every call. */
type NativeReply =
	| { ok: true; value?: unknown }
	| { ok: false; error: { code: string; message: string } };

/** The part of WebKit's message handler a call needs. */
interface ReplyHandler {
	postMessage(message: NativeMessage): Promise<unknown>;
}

/** How a call can be cancelled. */
export interface CallOptions {
	/**
	 * Aborting fails the call with `aborted` at once and sends `<module>.cancel` with the
	 * call's `callId`, which Swift answers by ending the work. An aborted signal fails the
	 * call without reaching Swift.
	 */
	signal?: AbortSignal;
	/**
	 * The work goes on after Swift answers, like a stream of events, so an abort after the
	 * answer still cancels it. Pass a signal the caller also aborts when the stream ends.
	 * @default false
	 */
	ongoing?: boolean;
}

/**
 * Sends `method` of `module` to Swift with `args` and resolves with what Swift
 * returned, typed as `Value` by the caller. Outside the app every call fails with code
 * `unavailable`, which keeps the same code testable in a browser and in Node.
 *
 * @template Value What the method returns on success.
 * @example let names = await call<string[]>("sound", "names");
 * @example let text = await call<string>("ocr", "read", { path }, { signal: request.signal });
 */
export async function call<Value = void>(
	module: string,
	method: string,
	args: Record<string, unknown> = {},
	options: CallOptions = {},
): Promise<Result<Value, NativeError>> {
	let { signal, ongoing = false } = options;
	if (signal === undefined) return send<Value>(module, method, args);
	if (signal.aborted) return failure(abortedError(module, method));
	let callId = generateUUID();
	let settleAborted: () => void = () => {};
	let aborted = new Promise<Result<Value, NativeError>>((resolve) => {
		settleAborted = () => resolve(failure(abortedError(module, method)));
	});
	let abort = () => {
		settleAborted();
		void send(module, "cancel", { callId });
	};
	signal.addEventListener("abort", abort, { once: true });
	let result = await Promise.race([send<Value>(module, method, { ...args, callId }), aborted]);
	if (!ongoing || isFailure(result)) signal.removeEventListener("abort", abort);
	return result;
}

/** The failure of a call its signal stopped. */
function abortedError(module: string, method: string): NativeError {
	return new NativeError("aborted", `${module}.${method} was aborted.`);
}

/** Posts one message to Swift and reads its reply as a `Result`. */
async function send<Value>(
	module: string,
	method: string,
	args: Record<string, unknown>,
): Promise<Result<Value, NativeError>> {
	let handler = replyHandler();
	if (handler === null) {
		return failure(
			new NativeError("unavailable", "This code is not running inside a desktop app."),
		);
	}
	let message: NativeMessage = { module, method, args };
	let view = requestView();
	if (view !== undefined) message.view = view;
	let reply: unknown;
	try {
		reply = await handler.postMessage(message);
	} catch (error) {
		return failure(
			new NativeError("bridge", error instanceof Error ? error.message : String(error)),
		);
	}
	if (!isReply(reply)) {
		return failure(
			new NativeError("bridge", `${module}.${method} answered something other than a reply.`),
		);
	}
	if (!reply.ok) return failure(new NativeError(reply.error.code, reply.error.message));
	return success(reply.value as Value);
}

/**
 * The `globalThis` property holding the channel to Swift when the router runs in the
 * bundled Bun process, which has no WebKit message handler.
 */
export const CHANNEL_GLOBAL = "__sdxcDesktopChannel";

/** The Bun runtime's channel, else WebKit's handler on this page, else `null` outside the app. */
function replyHandler(): ReplyHandler | null {
	let channel: unknown = Reflect.get(globalThis, CHANNEL_GLOBAL);
	if (typeof channel === "object" && channel !== null) {
		let post: unknown = Reflect.get(channel, "postMessage");
		if (typeof post === "function") {
			return { postMessage: (message) => Reflect.apply(post, channel, [message]) };
		}
	}
	let webkit: unknown = Reflect.get(globalThis, "webkit");
	if (typeof webkit !== "object" || webkit === null) return null;
	let handlers: unknown = Reflect.get(webkit, "messageHandlers");
	if (typeof handlers !== "object" || handlers === null) return null;
	let handler: unknown = Reflect.get(handlers, MESSAGE_HANDLER);
	if (typeof handler !== "object" || handler === null) return null;
	let post: unknown = Reflect.get(handler, "postMessage");
	if (typeof post !== "function") return null;
	return { postMessage: (message) => Reflect.apply(post, handler, [message]) };
}

/**
 * The `globalThis` function the server's bridge installs, answering the id of the page view
 * whose request is being handled; a page's own calls and calls outside a request have none.
 */
export const VIEW_GLOBAL = "__sdxcDesktopView";

/** The view whose request the current async scope is handling, if any. */
function requestView(): string | undefined {
	let current: unknown = Reflect.get(globalThis, VIEW_GLOBAL);
	if (typeof current !== "function") return undefined;
	let view: unknown = Reflect.apply(current, undefined, []);
	return typeof view === "string" ? view : undefined;
}

/** Whether `value` has the shape every Swift reply has. */
function isReply(value: unknown): value is NativeReply {
	if (typeof value !== "object" || value === null) return false;
	let ok: unknown = Reflect.get(value, "ok");
	if (ok === true) return true;
	if (ok !== false) return false;
	let error: unknown = Reflect.get(value, "error");
	return (
		typeof error === "object" &&
		error !== null &&
		typeof Reflect.get(error, "code") === "string" &&
		typeof Reflect.get(error, "message") === "string"
	);
}
