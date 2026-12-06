/**
 * The routes that reach macOS beyond the notes list: the Touch ID vault over the keychain,
 * notes in their own windows, the Windows page, export, import, Delete all and the About
 * controls. Every native call is stubbed, so each test states what macOS answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeStub, NativeStubs } from "@sdxc/desktop/test";

import { stubNative } from "@sdxc/desktop/test";
import { afterEach, describe, expect, test } from "vitest";

import { createWebRouter } from "~/app/initializers/router";
import { notesFromText, notesToMarkdown } from "~/app/models/notes";
import { lock } from "~/app/services/vault";

/** The origin the tests address the router with. */
const ORIGIN = "https://desktop.test";

/** The stub of the test that is running, restored after it. */
const STUB: { native?: NativeStub } = {};

afterEach(async () => {
	STUB.native?.restore();
	delete STUB.native;
	await lock();
});

/** Installs `stubs` for this test, plus the menu calls locking and unlocking make. */
function native(stubs: NativeStubs): NativeStub {
	STUB.native = stubNative({ "menu.setStatusSymbol": { value: null }, ...stubs });
	return STUB.native;
}

/** A browser over one router: it keeps the session cookie between requests, as the window does. */
function browser() {
	let router = createWebRouter();
	let jar = { cookie: "" };
	async function send(path: string, init: RequestInit = {}): Promise<Response> {
		let headers = new Headers(init.headers);
		if (jar.cookie !== "") headers.set("cookie", jar.cookie);
		let response = await router.fetch(new Request(`${ORIGIN}${path}`, { ...init, headers }));
		let set = response.headers.get("set-cookie");
		if (set !== null) jar.cookie = set.split(";")[0] ?? "";
		return response;
	}
	return {
		get: async (path: string) => (await send(path)).text(),
		post: (path: string, fields: Record<string, string> = {}) =>
			send(path, {
				method: "POST",
				headers: { "content-type": "application/x-www-form-urlencoded" },
				body: new URLSearchParams(fields),
			}),
	};
}

describe("the private note", () => {
	test("is locked at first, offering this Mac's Touch ID", async () => {
		native({ "auth.availability": { value: { available: true, biometry: "touchID" } } });
		let html = await browser().get("/vault");

		expect(html).toContain("Unlock with Touch ID");
		expect(html).not.toContain("Save to keychain");
	});

	test("unlocks with Touch ID, shows the keychain's note and saves it back", async () => {
		let calls = native({
			"auth.availability": { value: { available: true, biometry: "touchID" } },
			"auth.authenticate": { value: null },
			"keychain.get": { value: "the combination is 1234" },
			"keychain.set": { value: null },
		});
		let app = browser();
		let unlocked = await app.post("/vault/unlock");
		let page = await app.get("/vault");
		await app.post("/vault", { secret: "a new secret" });

		expect(unlocked.status).toBe(303);
		expect(page).toContain("the combination is 1234");
		expect(calls.calls).toContainEqual({
			module: "auth",
			method: "authenticate",
			args: { reason: "unlock your private note", allowPassword: true },
		});
		expect(calls.calls).toContainEqual({
			module: "menu",
			method: "setStatusSymbol",
			args: { symbol: "lock.open" },
		});
		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "keychain",
				method: "set",
				args: expect.objectContaining({ account: "private-note", secret: "a new secret" }),
			}),
		);
		expect(await app.get("/vault")).toContain("Saved to the keychain");
	});

	test("stays locked and says why when Touch ID is cancelled", async () => {
		native({
			"auth.availability": { value: { available: true, biometry: "touchID" } },
			"auth.authenticate": { error: { code: "cancelled", message: "You cancelled." } },
		});
		let app = browser();
		await app.post("/vault/unlock");
		let html = await app.get("/vault");

		expect(html).toContain("The vault stayed locked");
		expect(html).toContain("You cancelled.");
		expect(html).toContain("Unlock with Touch ID");
	});

	test("refuses a save while locked, and Lock hides the note again", async () => {
		let calls = native({
			"auth.availability": { value: { available: false, biometry: "none" } },
			"auth.authenticate": { value: null },
			"keychain.get": { value: "zebra-secret-42" },
		});
		let app = browser();
		await app.post("/vault", { secret: "sneaky" });
		expect(await app.get("/vault")).toContain("Unlock the vault before saving");

		await app.post("/vault/unlock");
		await app.post("/vault/lock");
		let html = await app.get("/vault");

		expect(html).toContain("Unlock with your password");
		expect(html).not.toContain("zebra-secret-42");
		expect(calls.calls.some((call) => call.method === "set")).toBe(false);
	});
});

describe("windows", () => {
	test("a note has a page of its own, and a missing one is not found", async () => {
		native({});
		let app = browser();
		await app.post("/", { body: "Alone in a window" });

		expect(await app.get("/notes/0")).toContain("Alone in a window");
		expect(await app.get("/notes/9")).toContain("That address is not part of this app.");
		expect(await app.get("/notes/x")).toContain("That address is not part of this app.");
	});

	test("Open in window opens the note's page titled with the note", async () => {
		let calls = native({ "windows.open": { value: 2 } });
		let app = browser();
		await app.post("/", { body: "Pop me out" });
		let response = await app.post("/notes/0/window");

		expect(response.status).toBe(303);
		expect(calls.calls).toContainEqual({
			module: "windows",
			method: "open",
			args: { path: "/notes/0", title: "Pop me out", width: 440, height: 320 },
		});
	});

	test("the Windows page lists each window and its buttons post the intent", async () => {
		let calls = native({
			"windows.list": {
				value: [
					{ id: 1, title: "Notes", path: "/", focused: true, main: true },
					{ id: 2, title: "Pop me out", path: "/notes/0", focused: false, main: false },
				],
			},
			"windows.close": { value: null },
		});
		let app = browser();
		let html = await app.get("/windows");
		await app.post("/windows/2", { intent: "close" });

		expect(html).toContain("Notes (main)");
		expect(html).toContain("/notes/0");
		expect(html.match(/value="close"/g)).toHaveLength(1);
		expect(calls.calls).toContainEqual({ module: "windows", method: "close", args: { id: 2 } });
	});
});

describe("files", () => {
	test("Export writes the notes as Markdown where the save panel says", async () => {
		let calls = native({
			"dialogs.saveFile": { value: "/Users/me/Desktop/Notes.md" },
			"files.writeText": { value: null },
		});
		let app = browser();
		await app.post("/", { body: "Exported" });
		await app.post("/export");

		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "files",
				method: "writeText",
				args: expect.objectContaining({
					path: "/Users/me/Desktop/Notes.md",
					text: "# Notes\n\n- Exported\n",
				}),
			}),
		);
		let html = await app.get("/");
		expect(html).toContain("Exported 1 note");
		expect(html).toContain("Show in Finder");
	});

	test("Import adds each line of the picked file, keeping its top line newest", async () => {
		native({
			"dialogs.openFile": { value: ["/Users/me/notes.md"] },
			"files.readText": { value: "# Notes\n\n- first\n- second\n" },
			"dock.bounce": { value: 1 },
		});
		let app = browser();
		await app.post("/import");
		let html = await app.get("/");

		expect(html).toContain("Imported 2 notes");
		expect(html.indexOf("first")).toBeLessThan(html.indexOf("second"));
	});

	test("Delete all asks first and only Delete All removes the notes", async () => {
		let answer = { button: 1 };
		native({ "dialogs.message": () => ({ value: { button: answer.button, suppressed: false } }) });
		let app = browser();
		await app.post("/", { body: "Keep me" });
		await app.post("/clear");
		expect(await app.get("/")).toContain("Keep me");

		answer.button = 0;
		await app.post("/clear");
		let html = await app.get("/");
		expect(html).toContain("Deleted every note");
		expect(html).toContain("No notes yet.");
	});

	test("Markdown round-trips through export and import", () => {
		let notes = [{ body: "one" }, { body: "two" }];
		expect(notesFromText(notesToMarkdown(notes), 280)).toEqual(notes);
		expect(notesFromText(`- ${"x".repeat(281)}\n\n* kept`, 280)).toEqual([{ body: "kept" }]);
	});
});

describe("about", () => {
	test("shows the app details and changes the appearance", async () => {
		let calls = native({
			"app.info": {
				value: {
					name: "Notes",
					version: "0.1.0",
					build: "0.1.0",
					systemVersion: "27.0",
					architecture: "arm64",
				},
			},
			"app.appearance": { value: { dark: false, setting: "system" } },
			"app.loginItem": { value: { enabled: false, status: "not-registered" } },
			"app.paths": { value: { data: "/Users/me/Library/Application Support/com.sdxc.macos" } },
			"app.setAppearance": { value: { dark: true, setting: "dark" } },
		});
		let app = browser();
		let html = await app.get("/about");
		await app.post("/system", { intent: "appearance", value: "dark" });

		expect(html).toContain("Notes 0.1.0 (0.1.0) on macOS 27.0, arm64.");
		expect(html).toContain("Appearance: system");
		expect(calls.calls).toContainEqual({
			module: "app",
			method: "setAppearance",
			args: { setting: "dark" },
		});
		expect(await app.get("/about")).toContain("Appearance: dark");
	});

	test("an update check without a feed says why", async () => {
		native({
			"updates.check": { error: { code: "no-feed", message: "The app declares no update feed." } },
		});
		let app = browser();
		await app.post("/system", { intent: "check-updates" });

		expect(await app.get("/about")).toContain("The app declares no update feed.");
	});
});
