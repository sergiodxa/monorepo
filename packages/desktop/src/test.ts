/**
 * Test helpers for code that calls native modules: `stubNative()` answers `call()` from
 * the test instead of Swift, and `sendEvent()` delivers an event the way the host does,
 * so a server handler that copies to the clipboard or reacts to a menu runs in Vitest.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeMessage } from "./native/call.js";

import { MESSAGE_HANDLER } from "./native/call.js";
import { dispatch } from "./native/events.js";

/** What a stubbed method answers: a value, or an error with a code. */
export type StubAnswer = { value?: unknown } | { error: { code: string; message?: string } };

/** Answers for `"<module>.<method>"`, as a value or a function of the call's arguments. */
export type NativeStubs = Record<
	string,
	StubAnswer | ((args: Record<string, unknown>) => StubAnswer | Promise<StubAnswer>)
>;

/** A stub in place: every call it saw, in order, and `restore()` to remove it. */
export interface NativeStub {
	calls: NativeMessage[];
	restore(): void;
}

/**
 * Installs `globalThis.webkit.messageHandlers.desktop` answering from `stubs`. A call
 * with no stub fails with code `unknown-method`, the way the host answers it.
 *
 * @example let native = stubNative({ "clipboard.readText": { value: "hi" } });
 */
export function stubNative(stubs: NativeStubs = {}): NativeStub {
	let previous: unknown = Reflect.get(globalThis, "webkit");
	let calls: NativeMessage[] = [];
	let handler = {
		async postMessage(message: NativeMessage) {
			calls.push(message);
			let stub = stubs[`${message.module}.${message.method}`];
			if (stub === undefined) {
				return {
					ok: false,
					error: {
						code: "unknown-method",
						message: `${message.module} has no method ${message.method}.`,
					},
				};
			}
			let answer = typeof stub === "function" ? await stub(message.args) : stub;
			if ("error" in answer) {
				return {
					ok: false,
					error: { code: answer.error.code, message: answer.error.message ?? "" },
				};
			}
			return { ok: true, value: answer.value };
		},
	};
	Reflect.set(globalThis, "webkit", { messageHandlers: { [MESSAGE_HANDLER]: handler } });
	return {
		calls,
		restore() {
			if (previous === undefined) Reflect.deleteProperty(globalThis, "webkit");
			else Reflect.set(globalThis, "webkit", previous);
		},
	};
}

/** Delivers `detail` to the listeners of `type`, as the host does when macOS reports it. */
export function sendEvent(type: string, detail: unknown): void {
	dispatch(type, detail);
}
