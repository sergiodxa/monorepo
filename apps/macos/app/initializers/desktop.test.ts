/**
 * Tests for the listeners that answer macOS: menu commands, a note's right-click menu
 * acting on the note it names, Open Recent showing the file, and a changed setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeStub } from "@sdxc/desktop/test";

import { sendEvent } from "@sdxc/desktop/test";
import { afterEach, expect, test, vi } from "vitest";

import { openDatabase } from "~/app/initializers/database";
import { listenToDesktop } from "~/app/initializers/desktop";
import { createNoteStore } from "~/app/models/notes";
import { isUnlocked, unlock } from "~/app/services/vault";
import { installNative, restoreNative } from "~/app/test/native";

/** The stub and listeners each test installs, removed after it. */
const RUN: { stop?: () => void } = {};

afterEach(() => {
	RUN.stop?.();
	restoreNative();
});

/** A store holding `bodies`, newest first, with every native call answered. */
async function start(...bodies: string[]) {
	let native = installNative({
		"settings.all": { value: { badge: true } },
		"dock.setBadge": { value: null },
		"menu.setStatusTitle": { value: null },
		"menu.setCommandEnabled": { value: null },
		"widgets.update": { value: null },
		"clipboard.writeText": { value: null },
		"windows.open": { value: 2 },
		"auth.authenticate": { value: null },
		"menu.setStatusSymbol": { value: null },
		"shell.showInFinder": { value: null },
	});
	let store = createNoteStore(await openDatabase());
	for (let body of [...bodies].reverse()) await store.add(body);
	RUN.stop = listenToDesktop(store);
	return native;
}

/** The calls to `module.method` seen so far. */
function callsTo(native: NativeStub, name: string) {
	return native.calls.filter((call) => `${call.module}.${call.method}` === name);
}

test("syncs the dock at launch", async () => {
	let native = await start("Newest", "Older");

	await vi.waitFor(() => expect(callsTo(native, "dock.setBadge")).toHaveLength(1));
});

test("Copy Latest Note copies the newest note", async () => {
	let native = await start("Newest", "Older");
	sendEvent("command", { command: "copy-latest", source: "menu" });

	await vi.waitFor(() =>
		expect(callsTo(native, "clipboard.writeText").map((call) => call.args)).toEqual([
			{ text: "Newest" },
		]),
	);
});

test("a changed setting syncs the dock again", async () => {
	let native = await start("Newest");
	await vi.waitFor(() => expect(callsTo(native, "dock.setBadge")).toHaveLength(1));
	sendEvent("setting", { key: "badge", value: false });

	await vi.waitFor(() => expect(callsTo(native, "dock.setBadge")).toHaveLength(2));
});

test("New Window opens the notes in another window", async () => {
	let native = await start();
	sendEvent("command", { command: "new-window", source: "shortcut" });

	await vi.waitFor(() =>
		expect(callsTo(native, "windows.open").map((call) => call.args)).toEqual([{ path: "/" }]),
	);
});

test("Lock Private Note locks the vault from the menu", async () => {
	await start();
	await unlock();
	expect(isUnlocked()).toBe(true);
	sendEvent("command", { command: "lock-vault", source: "menu" });

	await vi.waitFor(() => expect(isUnlocked()).toBe(false));
});

test("the right-click menu copies the note it was opened on", async () => {
	let native = await start("Newest", "Older");
	sendEvent("command", { command: "copy-note", source: "context-menu", context: "1" });

	await vi.waitFor(() =>
		expect(callsTo(native, "clipboard.writeText").map((call) => call.args)).toEqual([
			{ text: "Older" },
		]),
	);
});

test("the right-click menu opens its note in a window, and ignores a missing note", async () => {
	let native = await start("Newest");
	sendEvent("command", { command: "open-note-window", source: "context-menu", context: "7" });
	sendEvent("command", { command: "open-note-window", source: "context-menu", context: "0" });

	await vi.waitFor(() =>
		expect(callsTo(native, "windows.open").map((call) => call.args)).toEqual([
			{ path: "/notes/0", title: "Newest", width: 440, height: 320 },
		]),
	);
});

test("an Open Recent choice shows the file in Finder", async () => {
	let native = await start();
	sendEvent("open-file", { path: "/Users/me/Notes.md" });

	await vi.waitFor(() =>
		expect(callsTo(native, "shell.showInFinder").map((call) => call.args)).toEqual([
			{ paths: ["/Users/me/Notes.md"] },
		]),
	);
});
