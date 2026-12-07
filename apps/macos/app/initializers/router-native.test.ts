/**
 * The routes that reach macOS beyond the notes list: the Touch ID vault, notes in their own
 * windows and the share picker, reminders, contacts and speech, the Windows page with tabs,
 * print and PDF, export, Open in, Quick Look, import, Delete all, the About controls and
 * screenshot, the live note stream and the echo socket. Every native call is stubbed, so each test states the answers.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NativeStub, NativeStubs } from "@sdxc/desktop/test";

import { afterEach, describe, expect, test } from "vitest";

import { notesFromText, notesToMarkdown } from "~/app/models/notes";
import { lock } from "~/app/services/vault";
import { installNative, restoreNative, testRouter } from "~/app/test/native";

/** The origin the tests address the router with. */
const ORIGIN = "https://desktop.test";

/** What `windows.info` answers for the main window. */
const MAIN_WINDOW = {
	title: "Notes",
	path: "/",
	focused: true,
	main: true,
	minimized: false,
	fullScreen: false,
	alwaysOnTop: false,
	edited: false,
	file: null,
};

/** What `windows.info` answers for a note's own window. */
const NOTE_WINDOW = {
	...MAIN_WINDOW,
	title: "Pop me out",
	path: "/notes/0",
	focused: false,
	main: false,
};

afterEach(async () => {
	await lock();
	restoreNative();
});

/** Installs `stubs` for this test, plus the menu and auth calls locking and unlocking make. */
function native(stubs: NativeStubs): NativeStub {
	return installNative({
		"menu.updateStatusItem": { value: null },
		"auth.forget": { value: null },
		...stubs,
	});
}

/** A browser over one router: it keeps the session cookie between requests, as the window does. */
async function browser() {
	let router = await testRouter();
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
		send,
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
	test("asks for Touch ID on navigation, shows the keychain's note and saves it back", async () => {
		let calls = native({
			"auth.verify": { value: null },
			"keychain.get": { value: "the combination is 1234" },
			"keychain.set": { value: null },
		});
		let app = await browser();
		let page = await app.get("/vault");
		await app.post("/vault", { secret: "a new secret" });

		expect(page).toContain("the combination is 1234");
		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "auth",
				method: "verify",
				args: expect.objectContaining({ reason: "show your private note", password: true }),
			}),
		);
		expect(calls.calls).toContainEqual({
			module: "menu",
			method: "updateStatusItem",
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

	test("sends a cancelled check home, saying why, and never reads the keychain", async () => {
		let calls = native({
			"auth.verify": { error: { code: "cancelled", message: "You cancelled." } },
			"keychain.get": { value: "zebra-secret-42" },
		});
		let app = await browser();
		let response = await app.send("/vault");
		let home = await app.get("/");

		expect([response.status, response.headers.get("location")]).toEqual([303, `${ORIGIN}/`]);
		expect(home).toContain("The private note stayed locked");
		expect(home).toContain("You cancelled it.");
		expect(home).not.toContain("You cancelled.");
		expect(calls.calls.some((call) => call.module === "keychain")).toBe(false);
	});

	test("refuses a save that fails the check", async () => {
		let calls = native({
			"auth.verify": { error: { code: "failed", message: "No match." } },
		});
		let app = await browser();
		await app.post("/vault", { secret: "sneaky" });

		expect(calls.calls.some((call) => call.method === "set")).toBe(false);
	});

	test("Lock forgets the check and goes home", async () => {
		let calls = native({});
		let app = await browser();
		let response = await app.post("/vault/lock");

		expect(response.headers.get("location")).toBe(`${ORIGIN}/`);
		expect(calls.calls).toContainEqual({ module: "auth", method: "forget", args: {} });
		expect(calls.calls).toContainEqual({
			module: "menu",
			method: "updateStatusItem",
			args: { symbol: "note.text" },
		});
	});
});

describe("windows", () => {
	test("a note has a page of its own, and a missing one is not found", async () => {
		native({});
		let app = await browser();
		await app.post("/", { body: "Alone in a window" });

		expect(await app.get("/notes/0")).toContain("Alone in a window");
		expect(await app.get("/notes/9")).toContain("That address is not part of this app.");
		expect(await app.get("/notes/x")).toContain("That address is not part of this app.");
	});

	test("Open in window opens the note's page titled with the note", async () => {
		let calls = native({ "windows.open": { value: "w2" } });
		let app = await browser();
		await app.post("/", { body: "Pop me out" });
		let response = await app.post("/notes/0/window");

		expect(response.status).toBe(303);
		expect(calls.calls).toContainEqual({
			module: "windows",
			method: "open",
			args: { path: "/notes/0", title: "Pop me out", width: 440, height: 320 },
		});
	});

	test("Share offers the note's text to the share picker", async () => {
		let calls = native({ "shell.share": { value: { service: "Messages" } } });
		let app = await browser();
		await app.post("/", { body: "Share me" });
		let response = await app.post("/notes/0/share");

		expect(response.headers.get("location")).toContain("/notes/0");
		expect(calls.calls).toContainEqual({
			module: "shell",
			method: "share",
			args: { content: { text: "Share me" }, anchor: {} },
		});
	});

	test("Save as PDF writes the window's page where the save panel says", async () => {
		let calls = native({
			"dialogs.save": { value: "/Users/me/Desktop/Notes.pdf" },
			"windows.printToPDF": { value: "JVBERi0=" },
			"files.write": { value: null },
			"app.addRecentDocument": { value: null },
		});
		let app = await browser();
		await app.post("/windows/w1", { intent: "pdf" });

		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "files",
				method: "write",
				args: expect.objectContaining({ path: "/Users/me/Desktop/Notes.pdf", data: "JVBERi0=" }),
			}),
		);
		expect(calls.calls).toContainEqual({
			module: "app",
			method: "addRecentDocument",
			args: { path: "/Users/me/Desktop/Notes.pdf" },
		});
		expect(await app.get("/windows")).toContain("Saved as PDF");
	});

	test("Keep on top and Center reach the window, and a refusal says why", async () => {
		let calls = native({
			"windows.setAlwaysOnTop": { value: null },
			"windows.center": { error: { code: "not-found", message: "No window w4." } },
			"windows.list": { value: [] },
		});
		let app = await browser();
		await app.post("/windows/w4", { intent: "on-top" });
		expect(calls.calls).toContainEqual({
			module: "windows",
			method: "setAlwaysOnTop",
			args: { id: "w4", on: true },
		});

		await app.post("/windows/w4", { intent: "center" });
		let windowsPage = await app.get("/windows");
		expect(windowsPage).toContain("there anymore.");
		expect(windowsPage).not.toContain("No window w4.");
	});

	test("the Windows page lists each window and its buttons post the intent", async () => {
		let calls = native({
			"windows.list": { value: ["w1", "w2"] },
			"windows.info": ({ id }) => ({ value: id === "w1" ? MAIN_WINDOW : NOTE_WINDOW }),
			"windows.tabs": ({ id }) => ({ value: [id] }),
			"windows.close": { value: null },
		});
		let app = await browser();
		let html = await app.get("/windows");
		await app.post("/windows/w2", { intent: "close" });

		expect(html).toContain("Notes (main)");
		expect(html).toContain("/notes/0");
		expect(html.match(/value="close"/g)).toHaveLength(1);
		expect(calls.calls).toContainEqual({ module: "windows", method: "close", args: { id: "w2" } });
	});
});

describe("files", () => {
	test("Export writes the notes as Markdown where the save panel says", async () => {
		let calls = native({
			"dialogs.save": { value: "/Users/me/Desktop/Notes.md" },
			"files.write": { value: 20 },
		});
		let app = await browser();
		await app.post("/", { body: "Exported" });
		await app.post("/export");

		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "files",
				method: "write",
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
			"dialogs.open": { value: "/Users/me/notes.md" },
			"files.readText": { value: "# Notes\n\n- first\n- second\n" },
			"dock.bounce": { value: 1 },
		});
		let app = await browser();
		await app.post("/import");
		let html = await app.get("/");

		expect(html).toContain("Imported 2 notes");
		expect(html.indexOf("first")).toBeLessThan(html.indexOf("second"));
	});

	test("Delete all asks first and only Delete All removes the notes", async () => {
		let answer = { button: 1 };
		native({
			"dialogs.alert": () => ({
				value: { button: answer.button === 0 ? "Delete All" : "Cancel", checked: false },
			}),
		});
		let app = await browser();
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
				},
			},
			"os.info": { value: { macosVersion: "27.0", machine: "arm64" } },
			"app.appearance": { value: { dark: false, preference: "system" } },
			"app.openAtLogin": { value: { status: "not-registered" } },
			"app.paths": { value: { data: "/Users/me/Library/Application Support/com.sdxc.macos" } },
			"app.setAppearance": { value: { dark: true, preference: "dark" } },
		});
		let app = await browser();
		let html = await app.get("/about");
		await app.post("/system", { intent: "appearance", value: "dark" });

		expect(html).toContain("Notes 0.1.0 (0.1.0) on macOS 27.0, arm64.");
		expect(html).toContain("Appearance: system");
		expect(calls.calls).toContainEqual({
			module: "app",
			method: "setAppearance",
			args: { preference: "dark" },
		});
		expect(await app.get("/about")).toContain("Appearance: dark");
	});

	test("shows the power and displays, and keeps the Mac awake until turned off", async () => {
		let calls = native({
			"power.state": {
				value: {
					source: "battery",
					battery: { level: 0.8, charging: false, minutesRemaining: 90 },
					thermal: "nominal",
					lowPowerMode: false,
					idleSeconds: 3,
					locked: false,
				},
			},
			"screen.displays": {
				value: [
					{
						id: "37D8832A-2D66-02CA-B9F7-8F30A301B230",
						name: "Built-in Retina Display",
						frame: { x: 0, y: 0, width: 1512, height: 982 },
						visibleFrame: { x: 0, y: 32, width: 1512, height: 950 },
						scale: 2,
						primary: true,
						main: true,
						internal: true,
						refreshRate: 120,
					},
				],
			},
			"power.keepAwake": { value: null },
			"power.cancel": { value: null },
		});
		let app = await browser();
		let html = await app.get("/about");
		await app.post("/system", { intent: "awake", value: "on" });
		let awake = await app.get("/about");
		await app.post("/system", { intent: "awake", value: "off" });

		expect(html).toContain("On battery at 80%");
		expect(html).toContain("Built-in Retina Display 1512×982");
		expect(awake).toContain("Keep the Mac awake: on");
		let held = calls.calls.find((call) => call.method === "keepAwake");
		expect(calls.calls).toContainEqual({
			module: "power",
			method: "cancel",
			args: { id: held?.args.id },
		});
		expect(await app.get("/about")).toContain("Keep the Mac awake: off");
	});

	test("an update check without a feed says why", async () => {
		native({
			"updates.check": { error: { code: "no-feed", message: "The app declares no update feed." } },
		});
		let app = await browser();
		await app.post("/system", { intent: "check-updates" });

		let aboutPage = await app.get("/about");
		expect(aboutPage).toContain("Something went wrong.");
		expect(aboutPage).not.toContain("The app declares no update feed.");
	});
});

describe("tabs, reminders and speech", () => {
	test("the Windows page counts each window's tabs and merges every window into one", async () => {
		let calls = native({
			"windows.list": { value: ["w1", "w2"] },
			"windows.info": ({ id }) => ({ value: id === "w1" ? MAIN_WINDOW : NOTE_WINDOW }),
			"windows.tabs": ({ id }) => ({ value: id === "w1" ? ["w1", "w2"] : ["w2"] }),
			"windows.mergeAllWindows": { value: null },
		});
		let app = await browser();
		let html = await app.get("/windows");
		await app.post("/windows/w2", { intent: "merge" });

		expect(html).toContain("· 2 tabs");
		expect(calls.calls).toContainEqual({
			module: "windows",
			method: "mergeAllWindows",
			args: { id: "w2" },
		});
	});

	test("Remind Me Tomorrow adds the note to Reminders and says so on its page", async () => {
		let calls = native({
			"calendar.addReminder": {
				value: {
					id: "r1",
					title: "Call mom",
					notes: "Call mom",
					due: null,
					allDay: false,
					completed: false,
					completedAt: null,
					priority: "none",
					alert: null,
					listId: "L1",
				},
			},
		});
		let app = await browser();
		await app.post("/", { body: "Call mom" });
		let posted = await app.post("/notes/0/remind");

		expect(posted.headers.get("location")).toBe(`${ORIGIN}/notes/0`);
		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "calendar",
				method: "addReminder",
				args: expect.objectContaining({ title: "Call mom", notes: "Call mom" }),
			}),
		);
		expect(await app.get("/notes/0")).toContain("Added to Reminders");
	});

	test("Add a Contact adds the picked contact as the note's last line", async () => {
		let calls = native({
			"contacts.select": {
				value: {
					id: "c1",
					name: "Ada Lovelace",
					organization: "",
					emails: [{ kind: "work", label: "work", value: "ada@example.com" }],
					phones: [],
				},
			},
		});
		let app = await browser();
		await app.post("/", { body: "Call" });
		let posted = await app.post("/notes/0/contact");
		let html = await app.get("/notes/0");

		expect(posted.headers.get("location")).toBe(`${ORIGIN}/notes/0`);
		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "contacts",
				method: "select",
				args: expect.objectContaining({ fields: ["name", "organization", "emails", "phones"] }),
			}),
		);
		expect(html).toContain("Ada Lovelace (ada@example.com)");
		expect(html).toContain("Added Ada Lovelace (ada@example.com) to the note");
	});

	test("closing the contact picker leaves the note as it was", async () => {
		native({ "contacts.select": { value: null } });
		let app = await browser();
		await app.post("/", { body: "Call" });
		await app.post("/notes/0/contact");

		expect(await app.get("/notes/0")).not.toContain("to the note");
	});

	test("Remind Me Tomorrow says why when Reminders access is off", async () => {
		native({
			"calendar.addReminder": { error: { code: "denied", message: "Reminders access is off." } },
		});
		let app = await browser();
		await app.post("/", { body: "Call mom" });
		await app.post("/notes/0/remind");

		let notePage = await app.get("/notes/0");
		expect(notePage).toContain("You can change that in System Settings.");
		expect(notePage).not.toContain("Reminders access is off.");
	});

	test("Read Aloud speaks the note and Stop stops it", async () => {
		let calls = native({
			"speech.say": () => new Promise(() => {}),
			"speech.cancel": {},
		});
		let app = await browser();
		await app.post("/", { body: "Hello there" });
		await app.post("/notes/0/speech", { intent: "read" });
		await app.post("/notes/0/speech", { intent: "stop" });

		let spoken = calls.calls.filter((call) => call.module === "speech");
		expect(spoken).toEqual([
			{
				module: "speech",
				method: "say",
				args: { text: "Hello there", callId: expect.any(String) },
			},
			{ module: "speech", method: "cancel", args: { callId: spoken[0]?.args.callId } },
		]);
	});

	test("a note's page offers its Handoff activity, and the home list takes dropped files", async () => {
		native({});
		let app = await browser();
		await app.post("/", { body: "Hand me off" });

		expect(await app.get("/notes/0")).toContain(
			'"moduleUrl":"~/resources/components/note-activity"',
		);
		expect(await app.get("/")).toContain('data-mac-drop="notes"');
	});
});

describe("export extras", () => {
	test("Export shows the file as the window's proxy icon, and Quick Look previews it", async () => {
		let calls = native({
			"dialogs.save": { value: "/Users/me/Desktop/Notes.md" },
			"files.write": { value: 20 },
			"windows.current": { value: "w3" },
			"windows.setFile": { value: null },
			"quickLook.preview": { value: null },
		});
		let app = await browser();
		await app.post("/export");
		await app.post("/quick-look");

		expect(calls.calls).toContainEqual({
			module: "windows",
			method: "setFile",
			args: { id: "w3", path: "/Users/me/Desktop/Notes.md" },
		});
		expect(calls.calls).toContainEqual({
			module: "quickLook",
			method: "preview",
			args: { paths: ["/Users/me/Desktop/Notes.md"] },
		});
		expect(await app.get("/")).toContain("Quick Look");
	});

	test("Open in names the app macOS picks for the export and opens the file with it", async () => {
		let calls = native({
			"dialogs.save": { value: "/Users/me/Desktop/Notes.md" },
			"files.write": { value: 20 },
			"windows.current": { value: null },
			"shell.appFor": {
				value: {
					name: "TextEdit",
					identifier: "com.apple.TextEdit",
					path: "/System/Applications/TextEdit.app",
				},
			},
			"shell.openPath": { value: null },
		});
		let app = await browser();
		let before = await app.get("/");
		await app.post("/export");
		let after = await app.get("/");
		await app.post("/reveal", { intent: "open" });

		expect(before).not.toContain("Open in TextEdit");
		expect(after).toContain("Open in TextEdit");
		expect(calls.calls).toContainEqual({
			module: "shell",
			method: "appFor",
			args: { path: "/Users/me/Desktop/Notes.md" },
		});
		expect(calls.calls).toContainEqual({
			module: "shell",
			method: "openPath",
			args: { path: "/Users/me/Desktop/Notes.md" },
		});
	});

	test("Quick Look before any export beeps", async () => {
		let calls = native({ "sound.beep": { value: null } });
		await (await browser()).post("/quick-look");

		expect(calls.calls).toContainEqual({ module: "sound", method: "beep", args: {} });
	});
});

describe("about extras", () => {
	test("lists each permission's status without asking, and opens its privacy pane", async () => {
		let calls = native({
			"permissions.query": ({ kind }) => ({ value: kind === "reminders" ? "granted" : "denied" }),
			"permissions.openSettings": { value: null },
			"speech.voices": { value: [{ id: "v", name: "Samantha", language: "en-US" }] },
		});
		let app = await browser();
		let html = await app.get("/about");
		await app.post("/system", { intent: "permission", value: "location" });
		await app.post("/system", { intent: "permission", value: "contacts" });

		expect(html).toContain("Turn a note into a reminder. Allowed.");
		expect(html).toContain("Tag notes with where you wrote them. Not allowed.");
		expect(html).toContain("Allow location to see where these notes are written.");
		expect(html).toContain("1 voice can read notes aloud.");
		expect(calls.calls.some((call) => call.module === "location")).toBe(false);
		expect(calls.calls.some((call) => call.method === "request")).toBe(false);
		let queried = calls.calls
			.filter((call) => call.module === "permissions" && call.method === "query")
			.map((call) => call.args.kind);
		expect(new Set(queried)).toEqual(new Set(["camera", "location", "reminders", "microphone"]));
		expect(calls.calls.filter((call) => call.method === "openSettings")).toEqual([
			{ module: "permissions", method: "openSettings", args: { kind: "location" } },
		]);
		expect(await app.get("/about")).toContain("Notes does not use that");
	});

	test("asks for a permission macOS never asked about instead of opening its pane", async () => {
		let calls = native({
			"permissions.query": { value: "prompt" },
			"permissions.request": { value: "granted" },
			"permissions.openSettings": { value: null },
		});
		let app = await browser();
		let html = await app.get("/about");
		await app.post("/system", { intent: "permission", value: "reminders" });

		expect(html).toContain("Turn a note into a reminder. Not asked yet.");
		expect(html).toContain("Ask…");
		expect(calls.calls).toContainEqual({
			module: "permissions",
			method: "request",
			args: { kind: "reminders" },
		});
		expect(calls.calls.some((call) => call.method === "openSettings")).toBe(false);
	});

	test("saves a screenshot of the display where the save panel says", async () => {
		let calls = native({
			"permissions.query": { value: "granted" },
			"screen.capture": { value: btoa("png") },
			"dialogs.save": { value: "/Users/me/Desktop/Screenshot.png" },
			"files.write": { value: 3 },
		});
		let app = await browser();
		await app.post("/system", { intent: "screenshot" });

		expect(calls.calls).toContainEqual(
			expect.objectContaining({
				module: "files",
				method: "write",
				args: expect.objectContaining({
					path: "/Users/me/Desktop/Screenshot.png",
					data: btoa("png"),
				}),
			}),
		);
		expect(await app.get("/about")).toContain("Saved the screenshot");
	});

	test("without Screen Recording the screenshot opens its privacy pane and says what to allow", async () => {
		let calls = native({
			"permissions.query": { value: "denied" },
			"permissions.request": { value: "denied" },
			"permissions.openSettings": { value: null },
		});
		let app = await browser();
		await app.post("/system", { intent: "screenshot" });

		expect(calls.calls).toContainEqual({
			module: "permissions",
			method: "openSettings",
			args: { kind: "screenRecording" },
		});
		expect(calls.calls.some((call) => call.module === "screen")).toBe(false);
		expect(await app.get("/about")).toContain("System Audio Recording");
	});

	test("says where the notes are written once location is allowed", async () => {
		native({
			"permissions.query": { value: "granted" },
			"location.current": { value: { latitude: 41.3874, longitude: 2.1686, accuracy: 100 } },
		});

		expect(await (await browser()).get("/about")).toContain("Written near 41.39, 2.17.");
	});

	test("lists the crash reports and clears them", async () => {
		let calls = native({
			"crashes.reports": {
				value: [
					{
						id: "c1",
						reason: "Signal SIGSEGV (11)",
						stack: [],
						time: "2026-12-01T10:00:00Z",
						version: "0.1.0",
					},
				],
			},
			"crashes.clear": { value: null },
		});
		let app = await browser();
		let html = await app.get("/about");
		await app.post("/crashes/clear");

		expect(html).toContain("Signal SIGSEGV (11)");
		expect(calls.calls).toContainEqual({ module: "crashes", method: "clear", args: {} });
		expect(await app.get("/about")).toContain("Cleared the crash reports");
	});
});

describe("streams and sockets", () => {
	test("the note stream sends the count now and again after each change", async () => {
		native({});
		let app = await browser();
		let response = await app.send("/events/notes");
		let reader = response.body?.getReader();
		let decoder = new TextDecoder();
		let first = await reader?.read();
		await app.post("/", { body: "Streamed" });
		let second = await reader?.read();
		await reader?.cancel();

		expect(response.headers.get("content-type")).toBe("text/event-stream");
		expect(decoder.decode(first?.value)).toBe('data: {"count":0,"revision":0}\n\n');
		expect(decoder.decode(second?.value)).toBe('data: {"count":1,"revision":1}\n\n');
	});

	test("the echo socket accepts a page's WebSocket and refuses a plain request", async () => {
		native({});
		let app = await browser();
		let plain = await app.send("/socket/echo");
		let upgraded = await app.send("/socket/echo", {
			headers: { upgrade: "websocket", "x-desktop-socket": "7" },
		});

		expect(plain.status).toBe(426);
		expect(upgraded.status).toBe(200);
	});
});
