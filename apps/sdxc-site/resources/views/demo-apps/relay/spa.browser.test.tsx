/**
 * Runs Relay like a visitor's browser does and holds it to the single-page baseline: mailboxes,
 * conversations and contacts load into main with the sidebar kept, triage acts in place without
 * adding history, a reply redraws only the open conversation, and Back stays in the page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, describe, expect, test, vi } from "vitest";
import { userEvent } from "vitest/browser";

import type { MountedApp } from "~/app/test/spa-harness";

import { fieldMarkdown } from "~/app/test/rich-text";
import { mountApp } from "~/app/test/spa-harness";
import relay from "~/resources/views/demo-apps/relay";

import "@sdxc/ui/reset.css";
import "@sdxc/ui/theme.css";

let mounted: MountedApp | undefined;

afterEach(() => {
	mounted?.dispose();
	mounted = undefined;
});

/** The sidebar element a test marks to prove it is never replaced. */
function shell(): Element {
	let element = document.querySelector('[data-slot="app-shell-nav"]');
	if (element === null) throw new Error("Relay drew no shell");
	return element;
}

/** Presses a link or button the way a visitor does, so the island claims it first. */
function press(element: Element | null | undefined) {
	if (!(element instanceof HTMLElement)) throw new Error("Nothing to press");
	element.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
	element.click();
}

/** The address of the screen now in `main`. */
function screenUrl(): string | undefined {
	return document.querySelector<HTMLElement>("[data-main-region] [data-main-screen]")?.dataset.url;
}

/** The text of the toasts on screen. */
function toasts(): string {
	return [...document.querySelectorAll('[data-slot="toast-item"]')]
		.map((toast) => toast.textContent)
		.join(" ");
}

/** The reply field once its editor has hydrated and takes typing. */
async function replyField(): Promise<HTMLElement> {
	let field: HTMLElement | null = null;
	await vi.waitFor(() => {
		field = document.querySelector<HTMLElement>("#relay-reply-body[contenteditable=true]");
		expect(field).not.toBeNull();
	});
	return field!;
}

/** The form a reply field posts through. */
function form(field: HTMLElement): HTMLFormElement {
	let owner = field.closest("form");
	if (owner === null) throw new Error("The reply field sits outside a form");
	return owner;
}

/** The Markdown the reply form posts under `body`, read from its current field. */
function body(): string | undefined {
	let reply = document.querySelector<HTMLFormElement>("#relay-reply");
	let input = reply?.elements.namedItem("body");
	return input instanceof HTMLInputElement ? fieldMarkdown(input.value) : undefined;
}

describe("Relay as a single-page app", () => {
	test("opens mailboxes and contacts in main alone, one history entry each", async () => {
		mounted = await mountApp(relay, "relay", "inbox/2041");
		let marker = shell();
		let start = navigation.currentEntry?.index ?? 0;

		press(document.querySelector('a[data-main-nav="contacts"]'));
		await vi.waitFor(() => expect(screenUrl()).toBe("/showcase/relay/demo/contacts"));
		press(document.querySelector('a[data-main-nav="view:inbox"]'));
		await vi.waitFor(() => expect(screenUrl()).toMatch(/^\/showcase\/relay\/demo(\/inbox)?$/));

		expect(shell()).toBe(marker);
		expect(performance.getEntriesByType("navigation")).toHaveLength(1);
		expect((navigation.currentEntry?.index ?? 0) - start).toBe(2);
		expect(mounted.requests.every((request) => request.endsWith(" main"))).toBe(true);
	});

	test("archives in place with an Undo toast and no history entry", async () => {
		mounted = await mountApp(relay, "relay", "inbox/2041");
		let marker = shell();
		let start = navigation.currentEntry?.index ?? 0;

		press(document.querySelector('button[name="intent"][value="archive"]'));
		await vi.waitFor(() => expect(toasts()).toContain("archived"));

		expect(shell()).toBe(marker);
		expect(navigation.currentEntry?.index ?? 0).toBe(start);
		expect(mounted.requests.at(-1)).toMatch(/^POST \/showcase\/relay\/demo\/inbox\/2041 main$/);
		expect(location.pathname).not.toBe("/showcase/relay/demo/inbox/2041");
	});

	test("an archived conversation shows its reply box disabled", async () => {
		mounted = await mountApp(relay, "relay", "archived/2038");
		let field = await vi.waitFor(() => {
			let found = document.querySelector<HTMLElement>("#relay-reply-body[contenteditable=false]");
			if (!found) throw new Error("The reply field has not hydrated");
			return found;
		});
		let reply = form(field);
		expect(field.getAttribute("aria-disabled")).toBe("true");
		expect(
			reply.querySelector<HTMLButtonElement>('button[type="submit"]:not([form])')?.disabled,
		).toBe(true);
		expect(new FormData(reply).has("body")).toBe(false);
	});

	test("sends a reply through the conversation pane alone", async () => {
		mounted = await mountApp(relay, "relay", "inbox/2041");
		let list = document.querySelector("[data-split-view-item]")?.closest("ul, ol, [role='list']");
		let field = await replyField();
		await userEvent.click(field);
		await userEvent.keyboard("Thanks, sending it now.");

		press(form(field).querySelector('button[type="submit"]:not([form])'));
		await vi.waitFor(() => expect(toasts()).toContain("Reply sent"));

		expect(mounted.requests.at(-1)).toMatch(/^POST .+ relay-conversation$/);
		await vi.waitFor(() => expect(body()).toBe(""));
		expect(document.querySelector("[data-split-view-item]")?.closest("ul, ol, [role='list']")).toBe(
			list,
		);
	});

	test("a reply formatted with the toolbar posts Markdown, with Enter as a new line", async () => {
		mounted = await mountApp(relay, "relay", "inbox/2041");
		let field = await replyField();
		await userEvent.click(field);
		press(form(field).querySelector('button[aria-label="Bold"]'));
		await userEvent.keyboard("Fixed");
		press(form(field).querySelector('button[aria-label="Bold"]'));
		await userEvent.keyboard(" in the next release.{Enter}Thanks");

		expect(body()).toBe("**Fixed** in the next release.\n\nThanks\n");
		expect(mounted.requests.some((request) => request.startsWith("POST"))).toBe(false);
	});

	test("an empty reply is refused before it posts", async () => {
		mounted = await mountApp(relay, "relay", "inbox/2041");
		let field = await replyField();

		press(form(field).querySelector('button[type="submit"]:not([form])'));

		await vi.waitFor(() => expect(document.activeElement).toBe(field));
		expect(mounted.requests.some((request) => request.startsWith("POST"))).toBe(false);
	});

	test("goes back to the previous conversation without loading a document", async () => {
		mounted = await mountApp(relay, "relay", "inbox/2041");
		let marker = shell();

		press(document.querySelector('a[data-main-nav="contacts"]'));
		await vi.waitFor(() => expect(screenUrl()).toBe("/showcase/relay/demo/contacts"));
		navigation.back();
		await vi.waitFor(() => expect(screenUrl()).toBe("/showcase/relay/demo/inbox/2041"));

		expect(shell()).toBe(marker);
		expect(performance.getEntriesByType("navigation")).toHaveLength(1);
	});
});
