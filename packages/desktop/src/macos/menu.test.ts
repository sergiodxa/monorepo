/**
 * Tests for the `menu` module: a command catalog with typed context, the runner answering
 * `command` events and popups through middleware, shortcut bindings, and the runtime
 * updates to commands and the menu bar item.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "@remix-run/data-schema";
import { createContextKey } from "@remix-run/fetch-router";
import { failure, isFailure, isSuccess } from "@sdxc/result";
import { afterEach, describe, expect, expectTypeOf, test } from "vitest";

import type { NativeStub } from "../test.js";

import { sendEvent, stubNative } from "../test.js";

import type { CommandMiddleware } from "./menu.js";

import * as hotkeys from "./hotkeys.js";
import * as menu from "./menu.js";

/** The stubs and runners each test installs, removed after it. */
const CLEANUP: (NativeStub | { restore(): void })[] = [];

afterEach(() => {
	for (let item of CLEANUP.splice(0)) item.restore();
});

/** A catalog with a shortcut, a context schema and a page link. */
const COMMANDSET = menu.define({
	newNote: { label: "New Note", shortcut: "cmd+n" },
	deleteNote: { label: "Delete", context: s.number() },
	openHelp: { label: "Help", href: "/help" },
});

/** A key middleware publishes the note count under. */
const COUNT = createContextKey<number>();

/** Publishes {@link COUNT} for every run. */
function counted(count: number): CommandMiddleware<{ key: typeof COUNT; value: number }> {
	return async (context, next) => {
		context.set(COUNT, count);
		return next();
	};
}

/** Stubs `native`'s answers and removes them after the test. */
function stub(answers: Parameters<typeof stubNative>[0] = {}): NativeStub {
	let native = stubNative({ "menu.update": { value: undefined }, ...answers });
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
	test("names every command after its key and keeps schemas out of the written config", () => {
		expect(COMMANDSET.newNote).toEqual({ label: "New Note", shortcut: "cmd+n", name: "newNote" });
		expect(JSON.parse(JSON.stringify(COMMANDSET.deleteNote))).toEqual({
			label: "Delete",
			name: "deleteNote",
		});
		expect(COMMANDSET.deleteNote.context).toBeDefined();
	});

	test("accepts only shortcuts in ⌃⌥⇧⌘ order with a known key", () => {
		menu.define({ ok: { label: "OK", shortcut: "shift+cmd+s" } });
		// @ts-expect-error modifiers out of order
		menu.define({ wrong: { label: "Wrong", shortcut: "cmd+shift+s" } });
	});
});

describe("createCommands", () => {
	test("rejects a hotkeys catalog sharing a combination with a command", () => {
		let clashing = hotkeys.define({ capture: { shortcut: "cmd+n" } });
		let distinct = hotkeys.define({ capture: { shortcut: "ctrl+option+cmd+n" } });
		menu.createCommands(COMMANDSET, { hotkeys: distinct });
		// @ts-expect-error cmd+n is both a command's and a hotkey's shortcut
		menu.createCommands(COMMANDSET, { hotkeys: clashing });
	});

	test("answers a command event through middleware with its context validated", async () => {
		stub();
		let seen: unknown[] = [];
		let runner = menu.createCommands(COMMANDSET, { middleware: [counted(3)] }).map(
			COMMANDSET.deleteNote,
			menu.createCommand(COMMANDSET.deleteNote, ({ context, source, get }) => {
				expectTypeOf(context).toEqualTypeOf<number>();
				seen.push({ context, source, count: get(COUNT) });
			}),
		);
		await runner.listen({ signal: stopAfterTest().signal });
		sendEvent("command", { command: "deleteNote", source: "context-menu", context: "42" });
		sendEvent("command", { command: "deleteNote", source: "context-menu", context: '"x"' });
		await settled();

		expect(seen).toEqual([{ context: 42, source: "context-menu", count: 3 }]);
	});

	test("fails an invoked run whose context the schema rejects", async () => {
		let runner = menu.createCommands(COMMANDSET).map(
			COMMANDSET.deleteNote,
			menu.createCommand(COMMANDSET.deleteNote, () => {}),
		);
		// @ts-expect-error deleteNote takes a number
		let result = await runner.invoke(COMMANDSET.deleteNote, { context: "42" });

		expect(isFailure(result) && result.error.message).toMatch(/context is invalid/);
	});

	test("answers a handler's failed Result and an unmapped command as failures", async () => {
		let runner = menu.createCommands(COMMANDSET).map(
			COMMANDSET.newNote,
			menu.createCommand(COMMANDSET.newNote, () => failure(new Error("locked"))),
		);

		let failed = await runner.invoke(COMMANDSET.newNote);
		let unmapped = await runner.invoke(COMMANDSET.openHelp);

		expect(isFailure(failed) && failed.error.message).toBe("locked");
		expect(isFailure(unmapped) && unmapped.error.message).toMatch(/No handler/);
	});

	test("applies bindings in one call and restores the declared shortcuts when stopped", async () => {
		let native = stub();
		let controller = new AbortController();
		let runner = menu.createCommands(COMMANDSET);
		let result = await runner.listen({
			signal: controller.signal,
			bindings: { newNote: "shift+cmd+n", deleteNote: null },
		});
		controller.abort();
		await settled();

		expect(isSuccess(result)).toBe(true);
		expect(native.calls.map(({ args }) => args)).toEqual([
			{ commands: { newNote: { shortcut: "shift+cmd+n" }, deleteNote: { shortcut: null } } },
			{ commands: { newNote: { shortcut: "cmd+n" }, deleteNote: { shortcut: null } } },
		]);
	});

	test("runs the command chosen from a popup with the popup's context", async () => {
		let native = stub({ "menu.popup": { value: { command: "deleteNote" } } });
		let deleted: number[] = [];
		let runner = menu.createCommands(COMMANDSET).map(
			COMMANDSET.deleteNote,
			menu.createCommand(COMMANDSET.deleteNote, ({ context }) => void deleted.push(context)),
		);
		let result = await runner.popup({ name: "note", context: 7, x: 12, y: 40, window: "w1" });

		expect(isSuccess(result) && result.data).toEqual({ command: "deleteNote" });
		expect(deleted).toEqual([7]);
		expect(native.calls[0]?.args).toEqual({ name: "note", x: 12, y: 40, window: "w1" });
	});

	test("answers null for a dismissed popup of inline items", async () => {
		let native = stub({ "menu.popup": { value: { command: null } } });
		let items = [
			{ type: "command" as const, command: "newNote" as const },
			{ type: "separator" as const },
		];
		let result = await menu.createCommands(COMMANDSET).popup({ items, x: 1, y: 2 });

		expect(isSuccess(result) && result.data).toEqual({ command: null });
		expect(native.calls[0]?.args).toEqual({ items, x: 1, y: 2 });
	});
});

describe("update", () => {
	test("sends a command's changes and the menu bar item's in one call each", async () => {
		let native = stub({ "menu.updateStatusItem": { value: undefined } });
		let results = await Promise.all([
			menu.update(COMMANDSET.newNote, { enabled: false, checked: true, label: null }),
			menu.updateStatusItem({ title: null, symbol: "tray.full", visible: true }),
		]);

		expect(results.every(isSuccess)).toBe(true);
		expect(native.calls.map(({ method, args }) => [method, args])).toEqual([
			["update", { commands: { newNote: { enabled: false, checked: true, label: null } } }],
			["updateStatusItem", { title: null, symbol: "tray.full", visible: true }],
		]);
	});

	test("answers not-found for a command the config does not declare", async () => {
		stub({ "menu.update": { error: { code: "not-found", message: "No command" } } });
		let result = await menu.update({ name: "missing" }, { enabled: true });

		expect(isFailure(result) && result.error.code).toBe("not-found");
	});
});
