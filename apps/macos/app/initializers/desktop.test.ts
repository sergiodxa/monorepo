/**
 * Tests for the listeners that answer macOS: the Copy Latest Note command copies the
 * newest note, and a changed setting syncs the dock again.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeStub } from "@sdxc/desktop/test";

import { sendEvent, stubNative } from "@sdxc/desktop/test";
import { afterEach, expect, test, vi } from "vitest";

import { listenToDesktop } from "~/app/initializers/desktop";
import { createNoteStore } from "~/app/models/notes";
import { isUnlocked, unlock } from "~/app/services/vault";

/** The stub and listeners each test installs, removed after it. */
const RUN: { native?: NativeStub; stop?: () => void } = {};

afterEach(() => {
	RUN.stop?.();
	RUN.native?.restore();
});

/** A store holding `bodies`, newest first, with every native call answered. */
function start(...bodies: string[]) {
	let store = createNoteStore();
	for (let body of [...bodies].reverse()) store.add(body);
	RUN.native = stubNative({
		"settings.all": { value: { badge: true } },
		"dock.setBadge": { value: null },
		"menu.setStatusTitle": { value: null },
		"menu.setCommandEnabled": { value: null },
		"widgets.update": { value: null },
		"clipboard.writeText": { value: null },
		"windows.open": { value: 2 },
		"auth.authenticate": { value: null },
		"menu.setStatusSymbol": { value: null },
	});
	RUN.stop = listenToDesktop(store);
	return RUN.native;
}

/** The calls to `module.method` seen so far. */
function callsTo(native: NativeStub, name: string) {
	return native.calls.filter((call) => `${call.module}.${call.method}` === name);
}

test("syncs the dock at launch", async () => {
	let native = start("Newest", "Older");

	await vi.waitFor(() => expect(callsTo(native, "dock.setBadge")).toHaveLength(1));
});

test("Copy Latest Note copies the newest note", async () => {
	let native = start("Newest", "Older");
	sendEvent("command", { command: "copy-latest", source: "menu" });

	await vi.waitFor(() =>
		expect(callsTo(native, "clipboard.writeText").map((call) => call.args)).toEqual([
			{ text: "Newest" },
		]),
	);
});

test("a changed setting syncs the dock again", async () => {
	let native = start("Newest");
	await vi.waitFor(() => expect(callsTo(native, "dock.setBadge")).toHaveLength(1));
	sendEvent("setting", { key: "badge", value: false });

	await vi.waitFor(() => expect(callsTo(native, "dock.setBadge")).toHaveLength(2));
});

test("New Window opens the notes in another window", async () => {
	let native = start();
	sendEvent("command", { command: "new-window", source: "shortcut" });

	await vi.waitFor(() =>
		expect(callsTo(native, "windows.open").map((call) => call.args)).toEqual([{ path: "/" }]),
	);
});

test("Lock Private Note locks the vault from the menu", async () => {
	start();
	await unlock();
	expect(isUnlocked()).toBe(true);
	sendEvent("command", { command: "lock-vault", source: "menu" });

	await vi.waitFor(() => expect(isUnlocked()).toBe(false));
});
