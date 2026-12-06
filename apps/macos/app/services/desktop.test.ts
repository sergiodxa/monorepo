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

import { copyNote, notifySaved, ordered, syncDesktop } from "~/app/services/desktop";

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
		"widgets.update": done,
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

const NOTES = [{ body: "Third" }, { body: "Second" }, { body: "First" }];

describe("syncDesktop", () => {
	test("puts the count on the dock and menu bar and the latest notes in the widget", async () => {
		let native = install({ badge: true, widgetRows: 2 });
		await syncDesktop(NOTES);

		expect(argsOf(native, "dock.setBadge")).toEqual([{ label: 3 }]);
		expect(argsOf(native, "menu.setStatusTitle")).toEqual([{ title: "3" }]);
		expect(argsOf(native, "menu.setCommandEnabled")).toEqual([
			{ command: "copy-latest", enabled: true },
		]);
		expect(argsOf(native, "widgets.update")).toEqual([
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
		await syncDesktop([]);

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
		let native = install({}, { "clipboard.writeText": { value: null } });

		expect(await copyNote("Hello")).toBe(true);
		expect(argsOf(native, "clipboard.writeText")).toEqual([{ text: "Hello" }]);
		native.restore();
		expect(await copyNote("Hello")).toBe(false);
	});
});

describe("notifySaved", () => {
	test("stays quiet while the setting is off", async () => {
		let native = install({ notify: false });
		await notifySaved("Hello");

		expect(argsOf(native, "notifications.show")).toEqual([]);
	});

	test("asks for permission the first time and notifies once granted", async () => {
		let native = install(
			{ notify: true },
			{
				"notifications.permission": { value: "not-determined" },
				"notifications.requestPermission": { value: "granted" },
				"notifications.show": { value: "id-1" },
			},
		);
		await notifySaved("Hello");

		expect(argsOf(native, "notifications.requestPermission")).toHaveLength(1);
		expect(argsOf(native, "notifications.show")).toEqual([
			expect.objectContaining({ title: "Note saved", body: "Hello" }),
		]);
	});

	test("leaves notifications off when the user refused", async () => {
		let native = install({ notify: true }, { "notifications.permission": { value: "denied" } });
		await notifySaved("Hello");

		expect(argsOf(native, "notifications.show")).toEqual([]);
	});
});
