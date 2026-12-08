/**
 * Tests for the `hotkeys` module: binding a catalog's hotkeys when the runner listens,
 * answering presses through middleware, rebinding at run time, and parsing typed shortcuts.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { createContextKey } from "@remix-run/fetch-router";
import { failure, isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { Shortcut } from "../shortcut.js";
import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { HotkeyMiddleware } from "./hotkeys.js";

import * as hotkeys from "./hotkeys.js";

/** The stubs and runners each test installs, removed after it. */
const CLEANUP: (NativeStub | { restore(): void })[] = [];

afterEach(() => {
	for (let item of CLEANUP.splice(0)) item.restore();
});

/** A catalog with one hotkey bound by default and one left for the person to pick. */
const HOTKEYSET = hotkeys.define({
	quickCapture: { shortcut: "ctrl+option+cmd+n" },
	pasteLatest: {},
});

/** A key middleware publishes the note count under. */
const COUNT = createContextKey<number>();

/** Publishes {@link COUNT} for every press. */
function counted(count: number): HotkeyMiddleware<{ key: typeof COUNT; value: number }> {
	return async (context, next) => {
		context.set(COUNT, count);
		return next();
	};
}

/** Stubs every `hotkeys` call to succeed, answering `binding` with `shortcut`. */
function stubHotkeys(shortcut: Shortcut | null = null): NativeStub {
	let native = stubNative({
		"hotkeys.bind": { value: undefined },
		"hotkeys.unbind": { value: undefined },
		"hotkeys.binding": { value: shortcut },
	});
	CLEANUP.push(native);
	return native;
}

/** An abort controller aborted after the test, so listening runners stop. */
function stopAfterTest(): AbortController {
	let controller = new AbortController();
	CLEANUP.push({ restore: () => controller.abort() });
	return controller;
}

/** Resolves after queued microtasks and the handlers they start have run. */
async function settled(): Promise<void> {
	await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("define", () => {
	test("names every hotkey after its key", () => {
		expect(HOTKEYSET.quickCapture).toEqual({ shortcut: "ctrl+option+cmd+n", name: "quickCapture" });
		expect(HOTKEYSET.pasteLatest).toEqual({ name: "pasteLatest" });
	});

	test("accepts only shortcuts in ⌃⌥⇧⌘ order with a known key", () => {
		hotkeys.define({ ok: { shortcut: "shift+cmd+space" } });
		// @ts-expect-error modifiers out of order
		hotkeys.define({ wrong: { shortcut: "cmd+shift+space" } });
		// @ts-expect-error unknown key
		hotkeys.define({ typo: { shortcut: "cmd+spcae" } });
	});
});

describe("createHotkeys", () => {
	test("binds each mapped hotkey to its default, or unbinds it, when it listens", async () => {
		let native = stubHotkeys();
		let runner = hotkeys
			.createHotkeys(HOTKEYSET)
			.map(
				HOTKEYSET.quickCapture,
				hotkeys.createHotkey(HOTKEYSET.quickCapture, () => {}),
			)
			.map(
				HOTKEYSET.pasteLatest,
				hotkeys.createHotkey(HOTKEYSET.pasteLatest, () => {}),
			);
		let result = await runner.listen({ signal: stopAfterTest().signal });

		expect(isSuccess(result)).toBe(true);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["bind", { hotkey: "quickCapture", shortcut: "ctrl+option+cmd+n" }],
			["unbind", { hotkey: "pasteLatest" }],
		]);
	});

	test("binds the combinations the app passes instead of the defaults", async () => {
		let native = stubHotkeys();
		let runner = hotkeys
			.createHotkeys(HOTKEYSET)
			.map(
				HOTKEYSET.quickCapture,
				hotkeys.createHotkey(HOTKEYSET.quickCapture, () => {}),
			)
			.map(
				HOTKEYSET.pasteLatest,
				hotkeys.createHotkey(HOTKEYSET.pasteLatest, () => {}),
			);
		await runner.listen({
			signal: stopAfterTest().signal,
			bindings: { quickCapture: null, pasteLatest: "shift+cmd+v" },
		});

		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["unbind", { hotkey: "quickCapture" }],
			["bind", { hotkey: "pasteLatest", shortcut: "shift+cmd+v" }],
		]);
	});

	test("answers the first hotkey that failed to bind and still binds the rest", async () => {
		let native = stubNative({
			"hotkeys.bind": (args) =>
				args.hotkey === "quickCapture"
					? { error: { code: "taken", message: "In use" } }
					: { value: undefined },
		});
		CLEANUP.push(native);
		let runner = hotkeys
			.createHotkeys(HOTKEYSET)
			.map(
				HOTKEYSET.quickCapture,
				hotkeys.createHotkey(HOTKEYSET.quickCapture, () => {}),
			)
			.map(
				HOTKEYSET.pasteLatest,
				hotkeys.createHotkey(HOTKEYSET.pasteLatest, () => {}),
			);
		let result = await runner.listen({
			signal: stopAfterTest().signal,
			bindings: { pasteLatest: "shift+cmd+v" },
		});

		expect(isFailure(result) && result.error.code).toBe("taken");
		expect(native.calls.map(({ args }) => args.hotkey)).toEqual(["quickCapture", "pasteLatest"]);
	});

	test("runs a pressed hotkey's handler through the runner's and its own middleware", async () => {
		stubHotkeys();
		let seen: { hotkey: string; count: number }[] = [];
		let order: string[] = [];
		let own: HotkeyMiddleware = async (_context, next) => {
			order.push("own");
			return next();
		};
		let runner = hotkeys.createHotkeys(HOTKEYSET, { middleware: [counted(3)] }).map(
			HOTKEYSET.quickCapture,
			hotkeys.createHotkey(HOTKEYSET.quickCapture, {
				middleware: [own],
				handler: ({ hotkey, get }) => {
					order.push("handler");
					seen.push({ hotkey, count: get(COUNT) as number });
				},
			}),
		);
		await runner.listen({ signal: stopAfterTest().signal });
		sendEvent("hotkey", { hotkey: "quickCapture" });
		await settled();

		expect(seen).toEqual([{ hotkey: "quickCapture", count: 3 }]);
		expect(order).toEqual(["own", "handler"]);
	});

	test("types what middleware publishes in the handler", () => {
		hotkeys.createHotkey(HOTKEYSET.quickCapture, {
			middleware: [counted(1)],
			handler: ({ get }) => {
				expectTypeOf(get(COUNT)).toEqualTypeOf<number>();
			},
		});
	});

	test("unbinds its hotkeys and aborts presses in flight when the signal aborts", async () => {
		let native = stubHotkeys();
		let signals: AbortSignal[] = [];
		let runner = hotkeys.createHotkeys(HOTKEYSET).map(
			HOTKEYSET.quickCapture,
			hotkeys.createHotkey(HOTKEYSET.quickCapture, async ({ signal }) => {
				signals.push(signal);
				await new Promise(() => {});
			}),
		);
		let controller = new AbortController();
		await runner.listen({ signal: controller.signal });
		sendEvent("hotkey", { hotkey: "quickCapture" });
		await settled();
		controller.abort();
		await settled();

		expect(signals[0]?.aborted).toBe(true);
		expect(native.calls.at(-1)).toMatchObject({
			method: "unbind",
			args: { hotkey: "quickCapture" },
		});
	});

	test("invokes a handler as a press would and answers its failure", async () => {
		let runner = hotkeys.createHotkeys(HOTKEYSET).map(
			HOTKEYSET.pasteLatest,
			hotkeys.createHotkey(HOTKEYSET.pasteLatest, () => failure(new Error("Nothing to paste."))),
		);
		let outcome = await runner.invoke(HOTKEYSET.pasteLatest);

		expect(isFailure(outcome) && outcome.error.message).toBe("Nothing to paste.");
	});

	test("fails a hotkey nothing is mapped to", async () => {
		let outcome = await hotkeys.createHotkeys(HOTKEYSET).invoke(HOTKEYSET.quickCapture);

		expect(isFailure(outcome) && outcome.error.message).toBe(
			'No handler is mapped to the hotkey "quickCapture".',
		);
	});

	test("refuses to map a hotkey twice", () => {
		let quickCapture = hotkeys.createHotkey(HOTKEYSET.quickCapture, () => {});
		let runner = hotkeys.createHotkeys(HOTKEYSET).map(HOTKEYSET.quickCapture, quickCapture);
		// @ts-expect-error quickCapture is already mapped
		runner.map(HOTKEYSET.quickCapture, quickCapture);
	});
});

describe("bind", () => {
	test("sends the hotkey's name with each call", async () => {
		let native = stubHotkeys("shift+cmd+n");
		let results = await Promise.all([
			hotkeys.bind(HOTKEYSET.quickCapture, "shift+cmd+n"),
			hotkeys.binding(HOTKEYSET.quickCapture),
			hotkeys.unbind(HOTKEYSET.quickCapture),
		]);

		expect(results.map((result) => result.status)).toEqual(["success", "success", "success"]);
		expect(isSuccess(results[1]) && results[1].data).toBe("shift+cmd+n");
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["bind", { hotkey: "quickCapture", shortcut: "shift+cmd+n" }],
			["binding", { hotkey: "quickCapture" }],
			["unbind", { hotkey: "quickCapture" }],
		]);
	});

	test("answers taken for a combination another app holds", async () => {
		CLEANUP.push(stubNative({ "hotkeys.bind": { error: { code: "taken", message: "In use" } } }));
		let result = await hotkeys.bind(HOTKEYSET.quickCapture, "cmd+space");

		expect(isFailure(result) && result.error.code).toBe("taken");
	});

	test("fails with unavailable outside the app", async () => {
		let result = await hotkeys.unbind(HOTKEYSET.quickCapture);

		expect(isFailure(result) && result.error.code).toBe("unavailable");
	});
});

describe("parse", () => {
	test("reads any case, order and alias as the one spelling", () => {
		expect(hotkeys.parse("Cmd+Alt+N")).toEqual({ status: "success", data: "option+cmd+n" });
		expect(hotkeys.parse("command+control+shift+esc")).toMatchObject({
			data: "ctrl+shift+cmd+escape",
		});
		expect(hotkeys.parse("f12")).toMatchObject({ data: "f12" });
	});

	test("fails with invalid for an unknown key, modifier or a repeated modifier", () => {
		for (let text of ["cmd+spcae", "hyper+n", "cmd+cmd+n", "", "cmd+"]) {
			let result = hotkeys.parse(text);
			expect(isFailure(result) && result.error.code).toBe("invalid");
		}
	});
});
