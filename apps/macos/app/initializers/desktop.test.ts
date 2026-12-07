/**
 * Tests for the listeners that answer macOS: menu commands, a note's right-click menu
 * acting on the note it names, opened and dropped files, continued activities,
 * notification actions, the Services entry, the Shortcut and a changed setting.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeStub } from "@sdxc/desktop/test";

import { sendEvent } from "@sdxc/desktop/test";
import { afterEach, expect, test, vi } from "vitest";

import type { NoteStore } from "~/app/models/notes";

import { openDatabase } from "~/app/initializers/database";
import { listenToDesktop } from "~/app/initializers/desktop";
import { translate } from "~/app/initializers/i18n";
import { createNoteStore } from "~/app/models/notes";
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
		"menu.setCommandLabel": { value: null },
		"widgets.set": { value: null },
		"clipboard.write": { value: null },
		"windows.open": { value: "w2" },
		"auth.forget": { value: null },
		"menu.setStatusSymbol": { value: null },
		"shell.showInFinder": { value: null },
		"files.readText": ({ path }) => ({ value: `# ${String(path)}\n- first\n- second` }),
		"dock.bounce": { value: 1 },
		"spotlight.replace": { value: null },
		"app.focus": { value: null },
		"notifications.register": { value: null },
		"notifications.show": { value: "id-1" },
		"services.reply": { value: null },
		"intents.reply": { value: null },
		"calendar.addReminder": {
			value: {
				id: "r1",
				title: "t",
				notes: null,
				due: null,
				allDay: false,
				completed: false,
				completedAt: null,
				priority: "none",
				alert: null,
				listId: "L1",
			},
		},
		"speech.say": {},
		"speech.cancel": {},
	});
	let store = createNoteStore(await openDatabase());
	for (let body of [...bodies].reverse()) await store.add(body);
	RUN.stop = listenToDesktop(store, translate("en").intl);
	return Object.assign(native, { store });
}

/** The bodies `store` holds, newest first. */
async function bodies(store: NoteStore): Promise<string[]> {
	return (await store.list()).map((note) => note.body);
}

/** The calls to `module.method` seen so far. */
function callsTo(native: NativeStub, name: string) {
	return native.calls.filter((call) => `${call.module}.${call.method}` === name);
}

test("syncs the dock at launch", async () => {
	let native = await start("Newest", "Older");

	await vi.waitFor(() => expect(callsTo(native, "dock.setBadge")).toHaveLength(1));
});

test("relabels the menu commands in the Mac's language at launch", async () => {
	let native = await start();
	RUN.stop?.();
	RUN.stop = listenToDesktop(native.store, translate("es").intl);

	await vi.waitFor(() =>
		expect(callsTo(native, "menu.setCommandLabel").map((call) => call.args)).toEqual(
			expect.arrayContaining([
				{ command: "new-note", label: "New Note" },
				{ command: "new-note", label: "Nueva nota" },
				{ command: "read-note", label: "Leer en voz alta" },
			]),
		),
	);
});

test("Copy Latest Note copies the newest note", async () => {
	let native = await start("Newest", "Older");
	sendEvent("command", { command: "copy-latest", source: "menu" });

	await vi.waitFor(() =>
		expect(callsTo(native, "clipboard.write").map((call) => call.args)).toEqual([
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

test("Lock Private Note forgets the Touch ID check from the menu", async () => {
	let native = await start();
	sendEvent("command", { command: "lock-vault", source: "menu" });

	await vi.waitFor(() =>
		expect(native.calls).toContainEqual({ module: "auth", method: "forget", args: {} }),
	);
});

test("the right-click menu copies the note it was opened on", async () => {
	let native = await start("Newest", "Older");
	sendEvent("command", { command: "copy-note", source: "context-menu", context: "1" });

	await vi.waitFor(() =>
		expect(callsTo(native, "clipboard.write").map((call) => call.args)).toEqual([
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

test("an Open Recent PDF shows the file in Finder", async () => {
	let native = await start();
	sendEvent("open-file", { path: "/Users/me/Notes.pdf" });

	await vi.waitFor(() =>
		expect(callsTo(native, "shell.showInFinder").map((call) => call.args)).toEqual([
			{ paths: ["/Users/me/Notes.pdf"] },
		]),
	);
});

test("a Markdown file opened from Finder or the Dock is imported line by line", async () => {
	let native = await start("Kept");
	sendEvent("open-file", { path: "/Users/me/List.md" });

	await vi.waitFor(async () =>
		expect(await bodies(native.store)).toEqual(["first", "second", "Kept"]),
	);
	expect(callsTo(native, "shell.showInFinder")).toEqual([]);
});

test("files dropped on the notes list are imported, other drop targets are left alone", async () => {
	let native = await start();
	let drop = { window: 1, context: null, x: 10, y: 20 };
	sendEvent("drop", { ...drop, target: "elsewhere", paths: ["/a.md"] });
	sendEvent("drop", { ...drop, target: "notes", paths: ["/a.txt", "/photo.png"] });

	await vi.waitFor(async () => expect(await bodies(native.store)).toEqual(["first", "second"]));
	expect(callsTo(native, "files.readText").map((call) => call.args)).toEqual([{ path: "/a.txt" }]);
});

test("a continued note brings the app forward, and one with no path opens the notes", async () => {
	let native = await start();
	sendEvent("continue", { source: "spotlight", type: "x", path: "/notes/0", id: "note-1" });
	sendEvent("continue", { source: "activity", type: "x", path: null, title: null, url: null });

	await vi.waitFor(() => expect(callsTo(native, "app.focus")).toHaveLength(2));
	expect(callsTo(native, "windows.open").map((call) => call.args)).toEqual([{ path: "/" }]);
});

test("Remind Me in 10 Minutes shows the note again later", async () => {
	let native = await start("Call mom");
	let [note] = await native.store.list();
	await vi.waitFor(() => expect(callsTo(native, "notifications.register")).toHaveLength(1));
	sendEvent("notification", {
		id: "n1",
		kind: "saved",
		type: "action",
		action: "snooze",
		data: JSON.stringify({ note: note?.id, body: "Call mom" }),
	});

	await vi.waitFor(() =>
		expect(callsTo(native, "notifications.show").map((call) => call.args)).toEqual([
			expect.objectContaining({ kind: "saved", body: "Call mom", at: expect.any(String) }),
		]),
	);
});

test("Add a Line appends the typed reply to the note the notification named", async () => {
	let native = await start("Groceries", "Older");
	let [note] = await native.store.list();
	await vi.waitFor(() => expect(callsTo(native, "notifications.register")).toHaveLength(1));
	sendEvent("notification", {
		id: "n1",
		kind: "saved",
		type: "action",
		action: "addLine",
		data: JSON.stringify({ note: note?.id, body: "Groceries" }),
		reply: "milk",
	});

	await vi.waitFor(async () =>
		expect(await bodies(native.store)).toEqual(["Groceries\nmilk", "Older"]),
	);
});

test("New Note From Selection saves another app's selected text", async () => {
	let native = await start();
	sendEvent("service", { id: "s1", service: "save-as-note", returns: false, text: "  Selected  " });

	await vi.waitFor(async () => expect(await bodies(native.store)).toEqual(["Selected"]));
});

test("the Add Note shortcut saves its text and answers what it added", async () => {
	let native = await start();
	sendEvent("intent", { id: "i1", intent: "add-note", parameters: { text: "From Siri" } });
	sendEvent("intent", { id: "i2", intent: "add-note", parameters: { text: " " } });

	await vi.waitFor(() =>
		expect(callsTo(native, "intents.reply").map((call) => call.args)).toEqual(
			expect.arrayContaining([
				{ id: "i1", text: "Added “From Siri”." },
				{ id: "i2", error: "There was no text to save as a note." },
			]),
		),
	);
	expect(await bodies(native.store)).toEqual(["From Siri"]);
});

test("the right-click menu opens its note in a tab, reminds of it and reads it aloud", async () => {
	let native = await start("Newest");
	for (let command of ["open-note-tab", "remind-note", "read-note"]) {
		sendEvent("command", { command, source: "context-menu", context: "0" });
	}

	await vi.waitFor(() => expect(callsTo(native, "speech.say")).toHaveLength(1));
	expect(callsTo(native, "windows.open").map((call) => call.args)).toEqual([
		{ path: "/notes/0", title: "Newest", tab: true },
	]);
	expect(callsTo(native, "calendar.addReminder").map((call) => call.args)).toEqual([
		expect.objectContaining({ title: "Newest", notes: "Newest" }),
	]);
	expect(callsTo(native, "speech.say").map((call) => call.args)).toEqual([
		{ text: "Newest", callId: expect.any(String) },
	]);
});
