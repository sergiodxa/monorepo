/**
 * The script `bun run smoke` hands the window. It adds a note, checks the flashed
 * confirmation and the hydrated counter, opens About, checks an outside link stays
 * out of the window, and quits. The host calls `__desktopSmoke` after each load.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The note the run adds, unique per run so a note kept from an earlier run cannot pass for it. */
const SMOKE_NOTE = `Hello from the shell ${new Date().toISOString()}`;

/** Where the note survives the page loads of one run. */
const NOTE_KEY = "smoke-note";

/** @returns {Promise<void>} */
function pause(ms) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Sets the field to `value` the way typing does, so the counter hears it. */
function type(field, value) {
	field.value = value;
	field.dispatchEvent(new Event("input", { bubbles: true }));
}

/**
 * Whether the counter island hydrated: typing near the limit turns it to its warning
 * state, which only the browser runtime can do.
 *
 * @returns {Promise<boolean>}
 */
async function counterReacts(field, counter) {
	for (let attempt = 0; attempt < 20 && counter.dataset.state !== "warn"; attempt += 1) {
		type(field, "x".repeat(270));
		await pause(100);
	}
	let reacted = counter.dataset.state === "warn";
	type(field, "");
	return reacted;
}

/** The first page: fill the form with this run's note and submit it. */
function submitNote() {
	let field = document.querySelector("#note");
	if (!(field instanceof HTMLTextAreaElement)) return "fail: no note field";
	type(field, sessionStorage.getItem(NOTE_KEY) ?? SMOKE_NOTE);
	sessionStorage.setItem(NOTE_KEY, field.value);
	field.form?.requestSubmit();
	return "submitted";
}

/** The page after the redirect: the note is confirmed and listed, and the counter is live. */
async function checkHome() {
	let text = document.body.innerText;
	if (!text.includes("Note added")) return "skip: no confirmation on this page";
	if (!text.includes(sessionStorage.getItem(NOTE_KEY) ?? "")) return "fail: the note is not listed";
	let field = document.querySelector("#note");
	let counter = document.querySelector('[data-slot="character-count"]');
	if (!(counter instanceof HTMLElement) || !(await counterReacts(field, counter))) {
		return "fail: the character count did not hydrate";
	}
	location.assign("/about");
	return "confirmed, opening about";
}

/** About: the page rendered, and a link off the app leaves the window where it is. */
async function checkAbout() {
	if (!document.body.innerText.includes("another WebKit view")) return "fail: about";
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
	if (load === 1) return submitNote();
	if (location.pathname === "/about") return checkAbout();
	return checkHome();
};
