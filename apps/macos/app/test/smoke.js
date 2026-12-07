/**
 * The script `bun run smoke` hands the window, which drives the whole run from the first
 * page load through Remix's client navigation: the loopback origin and its session, a note,
 * the dock, widget, live count and clipboard, then About's modules, stream, socket and Back.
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
 * Calls a native module the way `@sdxc/desktop/macos` does. A refused call answers the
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

/**
 * The first step: the counter hydrated; fill the form with this run's note, keep a copy in
 * `localStorage` for the server view to read, and submit it in place.
 */
async function addNote() {
	if (!(await counterReacts())) return "fail: the character count did not hydrate";
	let field = document.querySelector("#note");
	if (!(field instanceof HTMLTextAreaElement)) return "fail: no note field";
	type(field, SMOKE_NOTE);
	localStorage.setItem("smoke:shared", SMOKE_NOTE);
	field.form?.requestSubmit();
	let landed = await until(
		() => document.body.innerText.includes("Note added") && pageText().includes(SMOKE_NOTE),
	);
	return landed ? null : "fail: no confirmation after adding";
}

/**
 * The page is on the app's loopback origin, the server refuses a request without the
 * session cookie, and the note stream reads as server-sent events with `EventSource`.
 */
async function checkOrigin() {
	if (location.protocol !== "http:" || location.hostname !== "127.0.0.1")
		return `fail: the page is on ${location.origin}, not the loopback server`;
	if (location.pathname !== "/")
		return `fail: the session exchange left the page on ${location.pathname}`;
	let anonymous = await fetch("/", { credentials: "omit", cache: "no-store" });
	if (anonymous.status !== 403)
		return `fail: a request without the session cookie answered ${anonymous.status}`;
	let source = new EventSource("/events/notes");
	let event = await new Promise((resolve) => {
		source.addEventListener("message", (message) => resolve(message.data), { once: true });
		source.addEventListener("error", () => resolve(null), { once: true });
		setTimeout(() => resolve(null), 5000);
	});
	source.close();
	if (typeof event !== "string" || !event.includes('"count"'))
		return "fail: EventSource did not read the note stream";
	return null;
}

/** The page's visible text. */
function pageText() {
	return document.body.innerText;
}

/**
 * The native side reflects the notes: the Dock takes the note count as its badge, and the
 * widget data and the settings defaults match. The Dock badge is write-only, so the app's own
 * count is what the badge shows.
 */
async function checkNative() {
	let count = document.querySelectorAll("li").length;
	let badge = await native("dock", "setBadge", { label: count > 0 ? count : null });
	if (typeof badge === "string") return `fail: the Dock badge is ${badge}`;
	let widget = await native("widgets", "get", { kind: "recent" });
	if (widget?.rows?.[0]?.title !== SMOKE_NOTE) return "fail: the widget does not show the note";
	let order = await native("settings", "get", { key: "order" });
	if (order !== "newest") return `fail: the order setting is ${order}`;
	return null;
}

/** The live count on the home page read the note stream and counts the notes listed. */
async function checkLiveCount() {
	let live = await until(() => {
		let count = document.querySelector('[data-slot="note-count"]');
		return count instanceof HTMLElement && count.hasAttribute("data-live");
	});
	if (!live) return "fail: the note count never read the stream";
	return null;
}

/** The newest note's Copy button posts in place, the clipboard holds the note, then what was there goes back. */
async function checkCopy() {
	let before = await native("clipboard", "readText");
	let button = document.querySelector('form[action="/copy"] button');
	if (!(button instanceof HTMLButtonElement)) return "fail: no Copy button";
	button.click();
	let copied = await until(() => pageText().includes("Copied to the clipboard"));
	let text = await native("clipboard", "readText");
	if (typeof before === "string") await native("clipboard", "write", { text: before });
	if (!copied) return "fail: no copy confirmation";
	return text === SMOKE_NOTE ? null : `fail: the clipboard holds ${text}`;
}

/** The About link replaces the page in place, with its URL in history. */
async function openAbout() {
	let link = document.querySelector('a[href="/about"]');
	if (!(link instanceof HTMLAnchorElement)) return "fail: no About link";
	link.click();
	let shown = await until(
		() => location.pathname === "/about" && pageText().includes("another WebKit view"),
	);
	return shown ? null : "fail: the About link did not show About";
}

/** The keychain stores, reads back and deletes an item, with no prompt for the app's own items. */
async function checkKeychain() {
	let account = "smoke-test";
	let stored = await native("keychain", "set", { account, secret: SMOKE_NOTE });
	if (typeof stored === "string") return `fail: the keychain refused to store (${stored})`;
	let read = await native("keychain", "get", { account });
	await native("keychain", "delete", { account });
	if (read !== SMOKE_NOTE) return `fail: the keychain gave back ${read}`;
	let gone = await native("keychain", "get", { account });
	return gone === null || gone === undefined ? null : "fail: the keychain item survived removal";
}

/** Whether the window `id` is still listed. */
async function isListed(id) {
	let open = await native("windows", "list");
	return Array.isArray(open) && open.includes(id);
}

/** The id of the main window, the one the run drives. */
async function mainWindow() {
	let open = await native("windows", "list");
	if (!Array.isArray(open)) return undefined;
	for (let id of open) {
		let info = await native("windows", "info", { id });
		if (info?.main === true) return id;
	}
	return undefined;
}

/** A second window opens signed in, shows the note and its path, and closes again. */
async function checkWindows() {
	let id = await native("windows", "open", { path: "/notes/0", title: "Smoke" });
	if (typeof id !== "string" || id.startsWith("refused")) return `fail: no second window (${id})`;
	let listed = await until(async () => {
		let info = await native("windows", "info", { id });
		return (await isListed(id)) && info?.path === "/notes/0";
	});
	let shown = await until(async () => {
		let found = await native("windows", "find", { id, text: SMOKE_NOTE });
		return found === true;
	});
	if (!shown) {
		await native("windows", "close", { id });
		return "fail: the second window did not show the note";
	}
	let placed = await placeWindow(id);
	await native("windows", "close", { id });
	if (!listed) return "fail: the second window is not listed";
	if (placed !== null) return placed;
	let closed = await until(async () => !(await isListed(id)));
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
	let main = await mainWindow();
	if (main === undefined) return "fail: no main window";
	let found = await native("windows", "find", { id: main, text: "WebKit" });
	if (found !== true) return `fail: find missed the page text (${JSON.stringify(found)})`;
	let missing = await native("windows", "find", { id: main, text: "zebra-not-here" });
	if (missing !== false) return "fail: find matched a missing word";
	let power = await native("power", "state");
	if (typeof power?.thermal !== "string") return `fail: no power state (${power})`;
	let displays = await native("screen", "displays");
	if (!Array.isArray(displays) || !displays.some((display) => display.primary))
		return `fail: no primary display (${JSON.stringify(displays)})`;
	return null;
}

/** A note opened as a tab joins the main window's tab group, and leaves it once closed. */
async function checkTabs() {
	let main = await mainWindow();
	if (main === undefined) return "fail: no main window";
	let id = await native("windows", "open", { path: "/notes/0", tab: true });
	if (typeof id !== "string" || id.startsWith("refused")) return `fail: no tab (${id})`;
	let grouped = await until(async () => {
		let tabs = await native("windows", "tabs", { id: main });
		return Array.isArray(tabs) && tabs.includes(id);
	});
	await native("windows", "close", { id });
	return grouped ? null : "fail: the tab is not in the main window's group";
}

/**
 * Spotlight takes an item and lets it go, and the status-only modules answer without a
 * prompt: each declared permission, the crash reports and the scheduled notifications.
 */
async function checkStatus() {
	let item = { id: "smoke", title: "Smoke", path: "/" };
	let indexed = await native("spotlight", "set", { domain: "smoke", items: [item] });
	await native("spotlight", "clear", { domain: "smoke" });
	if (typeof indexed === "string" && indexed !== "refused: unsupported")
		return `fail: Spotlight refused the item (${indexed})`;
	for (let kind of ["camera", "location", "reminders"]) {
		let status = await native("permissions", "query", { kind });
		if (typeof status !== "string" || status.startsWith("refused"))
			return `fail: no ${kind} status (${status})`;
	}
	if (!Array.isArray(await native("crashes", "reports"))) return "fail: no crash reports list";
	if (!Array.isArray(await native("notifications", "list")))
		return "fail: no pending notifications list";
	return null;
}

/** The About count reads the note stream, and the echo socket welcomes and answers in capitals. */
async function checkLive() {
	let live = await until(() => document.querySelector('[data-slot="note-count"][data-live]'));
	if (!live) return "fail: the About count never read the stream";
	let welcomed = await until(() =>
		document.querySelector('[data-slot="echo-log"]')?.textContent?.includes("Welcome"),
	);
	if (!welcomed) return "fail: the echo socket did not welcome the page";
	let field = document.querySelector('[data-slot="echo-log"] + form input');
	if (!(field instanceof HTMLInputElement)) return "fail: no echo field";
	field.value = "ping";
	field.form?.requestSubmit();
	let echoed = await until(() =>
		document.querySelector('[data-slot="echo-log"]')?.textContent?.includes("← PING"),
	);
	return echoed ? null : "fail: the echo socket did not answer";
}

/** About: the app's details, the keychain, windows and tabs, system modules, the stream and the socket. */
async function checkAbout() {
	if (!pageText().includes("Notes 0.1.0")) return "fail: no app details";
	return (
		(await checkKeychain()) ??
		(await checkWindows()) ??
		(await checkTabs()) ??
		(await checkSystem()) ??
		(await checkStatus()) ??
		(await checkLive())
	);
}

/** A link off the app leaves the window where it is, and Back and Forward move between pages in place. */
async function checkLeaving() {
	let outside = document.createElement("a");
	outside.href = "x-sdxc-desktop-smoke:outside";
	document.body.append(outside);
	outside.click();
	await pause(300);
	if (location.pathname !== "/about") return "fail: an outside link left the app";
	history.back();
	let back = await until(() => location.pathname === "/" && pageText().includes(SMOKE_NOTE));
	if (!back) return "fail: Back did not return to the notes";
	history.forward();
	let forward = await until(
		() => location.pathname === "/about" && pageText().includes("another WebKit view"),
	);
	if (!forward) return "fail: Forward did not return to About";
	history.back();
	let again = await until(() => location.pathname === "/" && pageText().includes(SMOKE_NOTE));
	return again ? null : "fail: Back after Forward did not return to the notes";
}

/**
 * The whole run, from the first page load: every later page arrives through client
 * navigation, so a second document load means navigation fell back and fails the run, and
 * the document the run started in must still be the one showing at its end.
 *
 * @param {number} load Which page load this is, counting from 1.
 * @returns {Promise<string>} What to log; `"done"` or `"fail …"` ends the run.
 */
globalThis.__desktopSmoke = async (load) => {
	if (load > 1) return `fail: page load ${load} at ${location.pathname}; navigation fell back`;
	let started = Symbol("smoke document");
	globalThis.__smokeDocument = started;
	let failure =
		(await checkOrigin()) ??
		(await addNote()) ??
		(await checkNative()) ??
		(await checkLiveCount()) ??
		(await checkCopy()) ??
		(await openAbout()) ??
		(await checkAbout()) ??
		(await checkLeaving());
	if (failure === null && globalThis.__smokeDocument !== started)
		return "fail: the document was replaced during the run";
	return failure ?? "done";
};
