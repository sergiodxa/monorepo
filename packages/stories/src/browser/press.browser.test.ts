/**
 * Tests that a marked control is pressed as a person would press it, down to opening the popover
 * or dialog it points at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, onTestFinished, test, vi } from "vitest";

import { pressMarked } from "./press.js";

/** Puts `html` in the page for one test. */
function mount(html: string) {
	let container = document.createElement("div");
	container.innerHTML = html;
	document.body.append(container);
	onTestFinished(() => container.remove());
	return container;
}

test("opens a popover and a dialog from their own buttons", () => {
	let container = mount(`
		<button popovertarget="menu" data-story-press></button><div id="menu" popover="manual"></div>
		<button commandfor="confirm" command="show-modal" data-story-press></button><dialog id="confirm"></dialog>
	`);
	pressMarked();
	expect(container.querySelector("#menu")?.matches(":popover-open")).toBe(true);
	expect(container.querySelector("dialog")?.open).toBe(true);
});

test("presses in order and leaves other controls alone", () => {
	let container = mount(
		`<button data-story-press>One</button><button>Two</button><button data-story-press>Three</button>`,
	);
	let pressed: string[] = [];
	container.addEventListener("click", (event) => {
		pressed.push((event.target as HTMLElement).textContent);
	});
	pressMarked();
	expect(pressed).toEqual(["One", "Three"]);
});

test("finds the control by selector inside the marked element", () => {
	let container = mount(
		`<div data-story-press="[aria-label=Menu]"><button>Home</button><button aria-label="Menu"></button></div>`,
	);
	let pressed: (string | null)[] = [];
	container.addEventListener("click", (event) => {
		pressed.push((event.target as HTMLElement).getAttribute("aria-label"));
	});
	pressMarked();
	expect(pressed).toEqual(["Menu"]);
});

test("warns about a selector that finds nothing and presses the rest", () => {
	let warn = vi.spyOn(console, "warn").mockImplementation(() => {});
	onTestFinished(() => warn.mockRestore());
	let container = mount(
		`<div data-story-press="[aria-label=Menu]"><button>Home</button></div><button data-story-press>Next</button>`,
	);
	let pressed: string[] = [];
	container.addEventListener("click", (event) => {
		pressed.push((event.target as HTMLElement).textContent);
	});
	pressMarked();
	expect(pressed).toEqual(["Next"]);
	expect(warn).toHaveBeenCalledExactlyOnceWith(
		`data-story-press="[aria-label=Menu]" found nothing to press inside`,
		container.firstElementChild,
	);
});
