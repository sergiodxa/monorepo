/**
 * The script `bun run smoke` hands the window. It adds a note, checks the confirmation and
 * the hydrated counter, checks the dock, widget, settings and clipboard through the native
 * modules, opens About, checks the keychain, a second window's placement, find in page,
 * power and displays, an outside link, and quits.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The note the run adds, unique per run so a note kept from an earlier run cannot pass for it. */
const SMOKE_NOTE = `Hello from the shell ${new Date().toISOString()}`;

/** @returns {Promise<void>} */
function pause(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Waits up to five seconds for `check` to answer true. */
async function until(check) {
	for (let attempt = 0; attempt < 50; attempt += 1) {
		if (await check()) return true;
		await pause(100);
	}
	return false;
}

/**
 * Calls a native module the way `@sdxc/desktop/native` does. A refused call answers the
 * error code as `"refused: <code>"`, which no check accepts as a value.
 */
async function native(module, method, args = {}) {
	let reply = await webkit.messageHandlers.desktop.postMessage({ module, method, args });
	return reply.ok ? reply.value : `refused: ${reply.error.code}`;
}

/** Sets the field to `value` the way typing does, so the counter hears it. */
function type(field, value) {
	field.value = value;
	field.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Whether the counter island hydrated: typing near the limit turns it to its warning state. */
async function counterReacts() {
	let field = document.querySelector("#note");
	let counter = document.querySelector('[data-slot="character-count"]');
	if (!(counter instanceof HTMLElement)) return false;
	let reacted = await until(() => {
		type(field, "x".repeat(270));
		return counter.dataset.state === "warn";
	});
	type(field, "");
	return reacted;
}

/** Where the note survives the page loads of one run. */
const NOTE_KEY = "smoke-note";

/** The note this run added, kept across its page loads. */
function runNote() {
	return sessionStorage.getItem(NOTE_KEY) ?? SMOKE_NOTE;
}

/** The first page: the counter hydrated; fill the form with this run's note and submit it. */
async function addNote() {
	if (!(await counterReacts())) return "fail: the character count did not hydrate";
	let field = document.querySelector("#note");
	if (!(field instanceof HTMLTextAreaElement)) return "fail: no note field";
	type(field, runNote());
	sessionStorage.setItem(NOTE_KEY, field.value);
	field.form?.requestSubmit();
	return "submitted";
}

/** The native side reflects the notes: dock badge, widget data and the settings defaults. */
async function checkNative() {
	let text = document.body.innerText;
	if (!text.includes("Note added")) return "fail: no confirmation after adding";
	if (!text.includes(runNote())) return "fail: the note is not listed";
	let count = document.querySelectorAll("li").length;
	let badge = await native("dock", "badge");
	if (badge !== String(count)) return `fail: the dock badge is ${badge}, not ${count}`;
	let widget = await native("widgets", "current", { kind: "recent" });
	if (widget?.rows?.[0]?.title !== runNote()) return "fail: the widget does not show the note";
	let order = await native("settings", "get", { key: "order" });
	if (order !== "newest") return `fail: the order setting is ${order}`;
	return null;
}

/** The second page: the native side is checked, then the newest note's Copy button posts. */
async function copyNewest() {
	let failure = await checkNative();
	if (failure !== null) return failure;
	sessionStorage.setItem("smoke-clipboard", JSON.stringify(await native("clipboard", "readText")));
	let button = document.querySelector('form[action="/copy"] button');
	if (!(button instanceof HTMLButtonElement)) return "fail: no Copy button";
	button.click();
	return "copying";
}

/** The third page: the clipboard holds the note, then what was there before goes back. */
async function checkCopied() {
	let text = await native("clipboard", "readText");
	let before = JSON.parse(sessionStorage.getItem("smoke-clipboard") ?? "null");
	if (before !== null) await native("clipboard", "writeText", { text: before });
	if (!document.body.innerText.includes("Copied to the clipboard"))
		return "fail: no copy confirmation";
	if (text !== runNote()) return `fail: the clipboard holds ${text}`;
	location.assign("/about");
	return "copied, opening about";
}

/** The keychain stores, reads back and deletes an item, with no prompt for the app's own items. */
async function checkKeychain() {
	let account = "smoke-test";
	let stored = await native("keychain", "set", { account, secret: SMOKE_NOTE });
	if (typeof stored === "string") return `fail: the keychain refused to store (${stored})`;
	let read = await native("keychain", "get", { account });
	await native("keychain", "remove", { account });
	if (read !== SMOKE_NOTE) return `fail: the keychain gave back ${read}`;
	let gone = await native("keychain", "get", { account });
	return gone === null || gone === undefined ? null : "fail: the keychain item survived removal";
}

/** A second window opens, shows up in the list with its path, and closes again. */
async function checkWindows() {
	let id = await native("windows", "open", { path: "/notes/0", title: "Smoke" });
	if (typeof id !== "number") return `fail: no second window (${id})`;
	let listed = await until(async () => {
		let open = await native("windows", "list");
		return (
			Array.isArray(open) && open.some((window) => window.id === id && window.path === "/notes/0")
		);
	});
	let placed = await placeWindow(id);
	await native("windows", "close", { id });
	if (!listed) return "fail: the second window is not listed";
	if (placed !== null) return placed;
	let closed = await until(async () => {
		let open = await native("windows", "list");
		return Array.isArray(open) && !open.some((window) => window.id === id);
	});
	return closed ? null : "fail: the second window did not close";
}

/** The second window moves and resizes where it is told, and Center keeps its size. */
async function placeWindow(id) {
	let moved = await native("windows", "setBounds", { id, x: 120, y: 140, width: 520, height: 400 });
	if (typeof moved === "string") return `fail: setBounds refused (${moved})`;
	let bounds = await native("windows", "bounds", { id });
	if (bounds?.x !== 120 || bounds?.y !== 140 || bounds?.width !== 520)
		return `fail: the window sits at ${JSON.stringify(bounds)}`;
	await native("windows", "center", { id });
	let centered = await native("windows", "bounds", { id });
	return centered?.width === 520 ? null : `fail: Center resized the window to ${centered?.width}`;
}

/** Find in page matches the About text and misses a word the page lacks; power and displays answer. */
async function checkSystem() {
	let [main] = (await native("windows", "list")).filter((window) => window.main);
	let found = await native("windows", "find", { id: main.id, text: "WebKit" });
	if (found?.matchFound !== true)
		return `fail: find missed the page text (${JSON.stringify(found)})`;
	let missing = await native("windows", "find", { id: main.id, text: "zebra-not-here" });
	if (missing?.matchFound !== false) return "fail: find matched a missing word";
	let power = await native("power", "state");
	if (typeof power?.thermal !== "string") return `fail: no power state (${power})`;
	let displays = await native("screen", "displays");
	if (!Array.isArray(displays) || !displays.some((display) => display.main))
		return `fail: no main display (${JSON.stringify(displays)})`;
	return null;
}

/** About: the page rendered with the app's details, the keychain and a second window work, and a link off the app leaves the window where it is. */
async function checkAbout() {
	if (!document.body.innerText.includes("another WebKit view")) return "fail: about";
	if (!document.body.innerText.includes("Notes 0.1.0")) return "fail: no app details";
	let failure = (await checkKeychain()) ?? (await checkWindows()) ?? (await checkSystem());
	if (failure !== null) return failure;
	let outside = document.createElement("a");
	outside.href = "x-sdxc-desktop-smoke:outside";
	document.body.append(outside);
	outside.click();
	await pause(300);
	return location.pathname === "/about" ? "done" : "fail: an outside link left the app";
}

/**
 * One step per page load.
 *
 * @param {number} load Which page load this is, counting from 1.
 * @returns {Promise<string>} What to log; `"done"` or `"fail …"` ends the run.
 */
globalThis.__desktopSmoke = async (load) => {
	if (load === 1) return addNote();
	if (document.body.innerText.trim() === "") return "skip: the redirect page";
	if (location.pathname === "/about") return checkAbout();
	if (document.body.innerText.includes("Copied to the clipboard")) return checkCopied();
	return copyNewest();
};
