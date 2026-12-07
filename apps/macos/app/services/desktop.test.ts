/**
 * Tests for what the notes app tells macOS, with the native modules answered by the test
 * the way Swift answers them inside the app.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeStub, NativeStubs } from "@sdxc/desktop/test";

import { stubNative } from "@sdxc/desktop/test";
import { afterEach, describe, expect, test } from "vitest";

import { translate } from "~/app/initializers/i18n";
import {
	celebrateSaved,
	copyNote,
	indexNotes,
	noteTitle,
	notifySaved,
	openNoteWindow,
	ordered,
	remindLater,
	syncDesktop,
} from "~/app/services/desktop";

/** The English translator the native text is written in. */
const EN = translate("en").intl;

/** The stub each test installs, removed after it. */
const STUB: { native?: NativeStub } = {};

afterEach(() => STUB.native?.restore());

/** Stubs every call these services make, with `settings` answering `settings.all`. */
function install(settings: Record<string, unknown>, extra: NativeStubs = {}): NativeStub {
	let done = { value: null };
	STUB.native = stubNative({
		"settings.all": { value: settings },
		"dock.setBadge": done,
		"menu.setStatusTitle": done,
		"menu.setCommandEnabled": done,
		"widgets.set": done,
		...extra,
	});
	return STUB.native;
}

/** The arguments of every call to `module.method`, in order. */
function argsOf(native: NativeStub, name: string) {
	return native.calls
		.filter((call) => `${call.module}.${call.method}` === name)
		.map((call) => call.args);
}

const NOTES = [
	{ id: 3, body: "Third" },
	{ id: 2, body: "Second" },
	{ id: 1, body: "First" },
];

describe("syncDesktop", () => {
	test("puts the count on the dock and menu bar and the latest notes in the widget", async () => {
		let native = install({ badge: true, widgetRows: 2 });
		await syncDesktop(NOTES, EN);

		expect(argsOf(native, "dock.setBadge")).toEqual([{ label: 3 }]);
		expect(argsOf(native, "menu.setStatusTitle")).toEqual([{ title: "3" }]);
		expect(argsOf(native, "menu.setCommandEnabled")).toEqual([
			{ command: "copy-latest", enabled: true },
		]);
		expect(argsOf(native, "widgets.set")).toEqual([
			{
				kind: "recent",
				data: {
					title: "Notes",
					value: "3",
					caption: "notes",
					rows: [{ title: "Third" }, { title: "Second" }],
					href: "/",
				},
			},
		]);
	});

	test("clears the badge when the setting is off and the menu bar title with no notes", async () => {
		let native = install({ badge: false, widgetRows: 3 });
		await syncDesktop([], EN);

		expect(argsOf(native, "dock.setBadge")).toEqual([{ label: null }]);
		expect(argsOf(native, "menu.setStatusTitle")).toEqual([{ title: null }]);
		expect(argsOf(native, "menu.setCommandEnabled")).toEqual([
			{ command: "copy-latest", enabled: false },
		]);
	});
});

describe("ordered", () => {
	test("reverses the list for oldest first and keeps it outside the app", async () => {
		install({ order: "oldest" });
		expect(await ordered(NOTES)).toEqual([...NOTES].reverse());
		STUB.native?.restore();

		expect(await ordered(NOTES)).toEqual(NOTES);
	});
});

describe("copyNote", () => {
	test("answers whether the clipboard took the note", async () => {
		let native = install({}, { "clipboard.write": { value: null } });

		expect(await copyNote("Hello")).toBe(true);
		expect(argsOf(native, "clipboard.write")).toEqual([{ text: "Hello" }]);
		native.restore();
		expect(await copyNote("Hello")).toBe(false);
	});
});

describe("notifySaved", () => {
	test("stays quiet while the setting is off", async () => {
		let native = install({ notify: false });
		await notifySaved({ id: 7, body: "Hello" }, EN);

		expect(argsOf(native, "notifications.show")).toEqual([]);
	});

	test("asks for permission the first time and notifies once granted", async () => {
		let native = install(
			{ notify: true },
			{
				"permissions.query": { value: "prompt" },
				"permissions.request": { value: "granted" },
				"notifications.register": { value: null },
				"notifications.show": { value: "note-7" },
			},
		);
		await notifySaved({ id: 7, body: "Hello" }, EN);

		expect(argsOf(native, "permissions.request")).toEqual([{ kind: "notifications" }]);
		expect(argsOf(native, "notifications.register")).toEqual([
			{
				kinds: [
					{
						name: "saved",
						dismiss: false,
						actions: [
							expect.objectContaining({ id: "snooze", title: "Remind Me in 10 Minutes" }),
							expect.objectContaining({ id: "addLine", reply: expect.any(Object) }),
						],
					},
				],
			},
		]);
		expect(argsOf(native, "notifications.show")).toEqual([
			{
				id: "note-7",
				kind: "saved",
				title: "Note saved",
				body: "Hello",
				data: JSON.stringify({ note: 7, body: "Hello" }),
			},
		]);
	});

	test("titles the buttons in the language it is given", async () => {
		let native = install(
			{ notify: true },
			{
				"permissions.query": { value: "granted" },
				"notifications.register": { value: null },
				"notifications.show": { value: "note-7" },
			},
		);
		await notifySaved({ id: 7, body: "Hola" }, translate("es").intl);

		let [registered] = argsOf(native, "notifications.register");
		expect(JSON.stringify(registered)).not.toContain("Remind Me");
		expect(argsOf(native, "notifications.show")).toEqual([
			expect.objectContaining({ title: "Nota guardada" }),
		]);
	});

	test("leaves notifications off when the user refused", async () => {
		let native = install({ notify: true }, { "permissions.query": { value: "denied" } });
		await notifySaved({ id: 7, body: "Hello" }, EN);

		expect(argsOf(native, "notifications.show")).toEqual([]);
	});
});

describe("remindLater", () => {
	test("shows the note again in ten minutes", async () => {
		let native = install(
			{},
			{ "notifications.register": { value: null }, "notifications.show": { value: "note-7" } },
		);
		let before = Date.now();
		await remindLater({ id: 7, body: "Hello" }, EN);

		let [shown] = argsOf(native, "notifications.show");
		expect(shown).toEqual(
			expect.objectContaining({
				id: "note-7",
				kind: "saved",
				title: "Reminder",
				body: "Hello",
				data: JSON.stringify({ note: 7, body: "Hello" }),
			}),
		);
		let at = Date.parse(String(shown?.at));
		expect(at - before).toBeGreaterThanOrEqual(600_000);
		expect(at - Date.now()).toBeLessThanOrEqual(600_000);
	});
});

describe("indexNotes", () => {
	test("replaces the notes in Spotlight, each opening its page", async () => {
		let native = install({}, { "spotlight.replace": { value: null } });
		await indexNotes(NOTES.slice(0, 2));

		expect(argsOf(native, "spotlight.replace")).toEqual([
			{
				domain: "notes",
				items: [
					{ id: "note-3", title: "Third", description: "Third", path: "/notes/0" },
					{ id: "note-2", title: "Second", description: "Second", path: "/notes/1" },
				],
			},
		]);
	});

	test("an empty list clears the notes from Spotlight", async () => {
		let native = install({}, { "spotlight.replace": { value: null } });
		await indexNotes([]);

		expect(argsOf(native, "spotlight.replace")).toEqual([{ domain: "notes", items: [] }]);
	});
});

describe("celebrateSaved", () => {
	test("taps the trackpad and plays Glass quietly", async () => {
		let native = install({}, { "app.haptic": { value: null }, "sound.play": { value: null } });
		await celebrateSaved();

		expect(argsOf(native, "app.haptic")).toEqual([{ pattern: "levelChange" }]);
		expect(argsOf(native, "sound.play")).toEqual([{ name: "Glass", volume: 0.4 }]);
	});
});

describe("noteTitle", () => {
	test("keeps the first line, cut to forty characters", () => {
		expect(noteTitle("Groceries\nmilk")).toBe("Groceries");
		expect(noteTitle("x".repeat(50))).toBe(`${"x".repeat(40)}…`);
	});
});

describe("openNoteWindow", () => {
	test("opens the note as a tab beside the current window", async () => {
		let native = install({}, { "windows.open": { value: "w4" } });
		await openNoteWindow({ id: 3, body: "Third" }, 0, { tab: true });

		expect(argsOf(native, "windows.open")).toEqual([
			{ path: "/notes/0", title: "Third", tab: true },
		]);
	});
});
