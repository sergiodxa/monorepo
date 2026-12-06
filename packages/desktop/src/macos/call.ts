/**
 * The channel from the server bundle to Swift. A call names a module and a method,
 * Swift answers through `WKScriptMessageHandlerWithReply`, and the promise settles
 * with a `Result`, so a refused permission or a missing item is a value to branch on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Result } from "@sdxc/result";

import { failure, success } from "@sdxc/result";

/** The message handler name both sides use. */
export const MESSAGE_HANDLER = "desktop";

/** Why Swift refused a call. `code` is stable across releases; `message` is for people. */
export class NativeError extends Error {
	override name = "NativeError";

	/** `unavailable` outside the app, `denied` for a refused permission, `not-found`, `invalid`, or a module's own code. */
	code: string;

	constructor(code: string, message: string) {
		super(message);
		this.code = code;
	}
}

/** The message Swift receives. */
export interface NativeMessage {
	module: string;
	method: string;
	args: Record<string, unknown>;
}

/** The reply Swift sends back for every call. */
type NativeReply =
	| { ok: true; value?: unknown }
	| { ok: false; error: { code: string; message: string } };

/** The part of WebKit's message handler a call needs. */
interface ReplyHandler {
	postMessage(message: NativeMessage): Promise<unknown>;
}

/**
 * Sends `method` of `module` to Swift with `args` and resolves with what Swift
 * returned. Outside the app every call fails with code `unavailable`, which keeps
 * the same code testable in a browser and in Node.
 *
 * @template Value What the method returns on success.
 */
export async function call<Value = void>(
	module: string,
	method: string,
	args: Record<string, unknown> = {},
): Promise<Result<Value, NativeError>> {
	let handler = replyHandler();
	if (handler === null) {
		return failure(
			new NativeError("unavailable", "This code is not running inside a desktop app."),
		);
	}
	let reply: unknown;
	try {
		reply = await handler.postMessage({ module, method, args });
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
	// The reply's shape is Swift's contract for this method; the wrappers own its type.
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
