/**
 * Moves around an open menu without a mouse. The gamepad and the arrow keys do the same: up and down
 * change of control, left and right change its value, and a button presses it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { iife } from "@sdxc/iife";

import type { PadState } from "./input";

import { PAD } from "./input";

/** How far the stick leans to move once, and how far back it comes before it can move again. */
const LEAN = { on: 0.55, off: 0.35 } as const;

/** Seconds a direction is held before it repeats, and between repeats. */
const REPEAT = { first: 0.4, next: 0.13 } as const;

const DIRECTIONS = [PAD.up, PAD.down, PAD.left, PAD.right] as const;

/** What starts the value of a button that takes an offer. The rest of it is the offer's id. */
export const OFFER_INTENT = "trade:";

/** One of the arrows of the gamepad. */
type Direction = (typeof DIRECTIONS)[number];

/** The arrow of the gamepad each key stands for. */
const ARROW_KEYS: Readonly<Record<string, Direction>> = {
	ArrowUp: PAD.up,
	ArrowDown: PAD.down,
	ArrowLeft: PAD.left,
	ArrowRight: PAD.right,
};

/** The direction a gamepad points to, by its arrows or by the side its left stick leans to most. */
export function directionOf(pad: PadState, before: Direction | null = null): Direction | null {
	let held = DIRECTIONS.find((button) => pad.buttons[button]?.pressed === true);
	if (held !== undefined) return held;
	let x = pad.axes[0] ?? 0;
	let y = pad.axes[1] ?? 0;
	let sideways = Math.abs(x) > Math.abs(y);
	let lean = Math.max(Math.abs(x), Math.abs(y));
	let leaning = iife(() => {
		if (sideways) return x < 0 ? PAD.left : PAD.right;
		return y < 0 ? PAD.up : PAD.down;
	});
	return lean > (leaning === before ? LEAN.off : LEAN.on) ? leaning : null;
}

/** Turns a held direction into single moves, so a stick steps through a menu like the arrows do. */
export class MenuPad {
	#direction: Direction | null = null;
	#wait = 0;

	/** The buttons that count as pressed in this frame, with the stick and the repeats as arrows. */
	read(pad: PadState | null, pressed: ReadonlySet<number>, seconds: number): ReadonlySet<number> {
		let direction = pad === null ? null : directionOf(pad, this.#direction);
		let moves = new Set([...pressed].filter((button) => !isDirection(button)));
		this.#wait -= seconds;
		let isNew = direction !== this.#direction;
		this.#direction = direction;
		if (direction === null || (!isNew && this.#wait > 0)) return moves;
		this.#wait = isNew ? REPEAT.first : REPEAT.next;
		return moves.add(direction);
	}

	/** Ignores a direction already held, so walking into a menu moves nothing until it is released. */
	hush(pad: PadState | null): void {
		this.#direction = pad === null ? null : directionOf(pad, this.#direction);
		this.#wait = Infinity;
	}
}

/** Whether a button is one of the arrows. */
function isDirection(button: number): boolean {
	return DIRECTIONS.some((direction) => direction === button);
}

/** The place a number of stops away, staying inside the ends; the first one when there is none yet. */
export function nextStop(current: number, by: number, count: number): number {
	return current === -1 ? 0 : Math.min(count - 1, Math.max(0, current + by));
}

/** The menu in front of the others: they stand on the page in the order they can cover each other. */
export function frontMenu(): HTMLDialogElement | null {
	return [...document.querySelectorAll<HTMLDialogElement>("dialog[open]")].at(-1) ?? null;
}

/**
 * The controls the focus stops at; of each list of radio buttons, only the one picked. What is inside
 * `data-resting` is on show for now, and only a press or a finger reaches it.
 */
function stopsOf(root: HTMLElement): HTMLElement[] {
	let controls = root.querySelectorAll<HTMLElement>("button, input, summary, select, a[href]");
	return [...controls].filter((control) => {
		if (control.matches("[data-beside]") || control.closest("[data-resting]") !== null)
			return false;
		if (control.closest("[hidden]") !== null || control.matches(":disabled")) return false;
		if (control.matches("details:not([open]) :not(summary)")) return false;
		return !(control instanceof HTMLInputElement) || control.type !== "radio" || control.checked;
	});
}

/** Moves to the control a number of places away, stopping at the ends. */
function moveFocus(root: HTMLElement, by: number): void {
	let stops = stopsOf(root);
	let current = stops.findIndex((stop) => stop === document.activeElement);
	let next = stops[nextStop(current, by, stops.length)];
	next?.focus({ focusVisible: true });
	next?.scrollIntoView({ block: "nearest" });
}

/** The sides of a control on the page. */
export type Box = Pick<DOMRect, "left" | "right" | "top" | "bottom">;

/** How far apart two stretches of a line are, or zero when they overlap. */
function gapOf(from: number, to: number, start: number, end: number): number {
	return Math.max(0, start - to, from - end);
}

/** How much more a step to the side counts than one straight ahead. */
const ASIDE = 3;

/** What a control that only touches the stretch ahead costs, so the one straight ahead wins over it. */
const TOUCHING = 0.5;

/** How far aside of a stretch another one is; one that shares less than a pixel with it counts as aside. */
function asideOf(from: number, to: number, start: number, end: number): number {
	let gap = gapOf(from, to, start, end);
	if (gap > 0) return gap * ASIDE;
	return Math.min(to, end) - Math.max(from, start) < 1 ? TOUCHING : 0;
}

/**
 * The control a direction leads to in a menu laid out in two dimensions: the closest one on that side,
 * preferring what is straight ahead. Answers -1 where there is nothing further.
 */
export function neighborOf(boxes: ReadonlyArray<Box>, from: Box, direction: number): number {
	let best = { index: -1, cost: Infinity };
	for (let [index, box] of boxes.entries()) {
		let ahead = iife(() => {
			if (direction === PAD.right) return box.left - from.right;
			if (direction === PAD.left) return from.left - box.right;
			return direction === PAD.down ? box.top - from.bottom : from.top - box.bottom;
		});
		if (ahead < -1) continue;
		let isSideways = direction === PAD.right || direction === PAD.left;
		let aside = isSideways
			? asideOf(from.top, from.bottom, box.top, box.bottom)
			: asideOf(from.left, from.right, box.left, box.right);
		let cost = ahead + aside;
		if (cost < best.cost) best = { index, cost };
	}
	return best.index;
}

/** Whether an element has more in it than it shows, and moves to show it. */
function isScroller(element: Element): boolean {
	if (element.scrollHeight <= element.clientHeight + 1) return false;
	return ["auto", "scroll"].includes(getComputedStyle(element).overflowY);
}

/** The part of a menu that scrolls and holds an element, or null for one that only the menu itself holds. */
function listOf(root: HTMLElement, element: Element | null): Element | null {
	let holder = element;
	while (holder !== null && holder !== root && root.contains(holder)) {
		if (isScroller(holder)) return holder;
		holder = holder.parentElement;
	}
	return null;
}

/**
 * The slot a direction leads to. Up and down go through all of a list that scrolls, the part out of sight
 * included, before they leave it for what stands on the page beyond it. They stay in a board set `apart`.
 */
function slotAt(
	root: HTMLElement,
	current: Element,
	direction: Direction,
): HTMLElement | undefined {
	let isUpright = direction === PAD.up || direction === PAD.down;
	let board = isUpright ? current.closest('[data-grid="apart"]') : null;
	let stops = stopsOf(board instanceof HTMLElement ? board : root).filter(
		(stop) => stop !== current && stop.offsetParent !== null,
	);
	let from = current.getBoundingClientRect();
	let closest = (among: HTMLElement[]) =>
		among[
			neighborOf(
				among.map((stop) => stop.getBoundingClientRect()),
				from,
				direction,
			)
		];
	let list = isUpright ? listOf(root, current) : null;
	let inside = list === null ? undefined : closest(stops.filter((stop) => list.contains(stop)));
	return inside ?? closest(stops);
}

/** Moves through a menu of slots in the direction pressed, answering whether the focus is in one. */
function moveInGrid(root: HTMLElement, direction: Direction): boolean {
	let current = document.activeElement;
	if (current === null || current.closest("[data-grid]") === null) return false;
	let next = slotAt(root, current, direction);
	next?.focus({ focusVisible: true });
	next?.scrollIntoView({ block: "nearest" });
	return true;
}

/** Picks the radio button beside one, around the ends of its list. */
function moveChoice(current: HTMLInputElement, by: number): void {
	let list = [...(current.closest("fieldset")?.querySelectorAll("input") ?? [])];
	let next = list[(list.indexOf(current) + by + list.length) % list.length];
	next?.focus({ focusVisible: true });
	next?.click();
}

/**
 * Opens the part of a menu beside the one open, leaving the pointer for the page to place. A menu that shows
 * one thing of a row at a time has a button to each side of it instead.
 */
function moveTab(root: HTMLElement, by: number): void {
	root.querySelector<HTMLButtonElement>(`button[data-beside="${by}"]`)?.click();
	let tabs = [...root.querySelectorAll<HTMLInputElement>("[data-tabs] input")];
	let open = tabs.findIndex((tab) => tab.checked);
	if (open !== -1) tabs[(open + by + tabs.length) % tabs.length]!.click();
}

/**
 * Changes the value of the focused control: the next choice, one notch of a slider, or a switch. On a
 * button, which has no value, it changes the part of the menu that is open.
 */
function moveValue(root: HTMLElement, by: 1 | -1): void {
	let current = document.activeElement;
	if (!(current instanceof HTMLInputElement)) {
		moveTab(root, by);
		return;
	}
	if (current.type === "radio") moveChoice(current, by);
	if (current.type === "checkbox" && current.checked !== by > 0) current.click();
	if (current.type === "range") {
		let before = current.value;
		if (by > 0) current.stepUp();
		else current.stepDown();
		if (current.value === before) return;
		current.dispatchEvent(new Event("input", { bubbles: true }));
		current.dispatchEvent(new Event("change", { bubbles: true }));
	}
}

/** The first offer of the menu in front, on the parts of a menu that have a list of them. */
function firstOffer(): HTMLElement | null {
	return frontMenu()?.querySelector<HTMLElement>("[data-offer]") ?? null;
}

/** Puts the pointer on the first offer of the menu in front. */
export function startOffers(): void {
	firstOffer()?.focus();
}

/** Puts the pointer back on the first offer when the one it was on is gone. */
export function keepOffer(): void {
	if (document.activeElement?.closest("[data-offer]") === null) startOffers();
}

/** Puts the pointer on the offer with an id, or on the first one when it is gone. */
export function pointAt(id: string | null): void {
	let offers = [...(frontMenu()?.querySelectorAll<HTMLElement>("[data-offer]") ?? [])];
	let offer = offers.find((one) => one.getAttribute("value") === `${OFFER_INTENT}${id}`);
	(offer ?? offers[0])?.focus();
	offer?.scrollIntoView({ block: "nearest" });
}

/**
 * Puts the pointer back in the menu in front after what it was on went away: on the control that matches,
 * or on the first one. A pointer still in the menu stays.
 */
export function settleFocus(selector: string): void {
	let menu = frontMenu();
	let current = document.activeElement;
	if (menu === null || (current !== menu && menu.contains(current))) return;
	let next = menu.querySelector<HTMLElement>(selector);
	if (next === null) moveFocus(menu, 0);
	else next.focus({ focusVisible: true });
}

/** Puts the pointer on the control of the menu in front that matches. */
export function pointTo(selector: string): void {
	let control = frontMenu()?.querySelector<HTMLElement>(selector);
	control?.focus({ focusVisible: true });
	control?.scrollIntoView({ block: "nearest" });
}

/** How fast the right stick moves what does not fit in a menu, in heights of it for each second. */
const SCROLL_SPEED = 1.5;

/**
 * What the right stick moves: the menu itself, or else the part of it with only words to read, which no
 * arrow reaches, or else the list the pointer is in.
 */
function scrollerOf(root: HTMLElement): Element | null {
	if (isScroller(root)) return root;
	let parts = [...root.querySelectorAll("*")].filter(isScroller);
	let words = parts.find((part) => part.querySelector("button, input, summary, select") === null);
	return words ?? listOf(root, document.activeElement) ?? parts[0] ?? null;
}

/** Moves a menu taller than the page with the right stick, so what no control leads to can be read as well. */
export function scrollMenu(root: HTMLElement, pad: PadState | null, seconds: number): void {
	let lean = pad?.axes[3] ?? 0;
	if (Math.abs(lean) < LEAN.off) return;
	let scroller = scrollerOf(root);
	scroller?.scrollBy({
		top: lean * seconds * SCROLL_SPEED * scroller.clientHeight,
		behavior: "instant",
	});
}

/** Applies the gamepad buttons that just went down to a menu. */
export function steerMenu(root: HTMLElement, pressed: ReadonlySet<number>): void {
	let direction = DIRECTIONS.find((one) => pressed.has(one));
	if (direction !== undefined && moveInGrid(root, direction)) return;
	if (pressed.has(PAD.down)) moveFocus(root, 1);
	if (pressed.has(PAD.up)) moveFocus(root, -1);
	if (pressed.has(PAD.right)) moveValue(root, 1);
	if (pressed.has(PAD.left)) moveValue(root, -1);
	if (!pressed.has(PAD.cross)) return;
	let current = document.activeElement;
	if (current instanceof HTMLElement && current !== root && root.contains(current)) current.click();
	else moveFocus(root, 0);
}

/**
 * Applies a key to a menu, answering whether it used it. Enter also presses what a browser only
 * presses with the space bar; on buttons it already works, so it is left to the browser.
 */
export function steerMenuWithKey(root: HTMLElement, code: string): boolean {
	let direction = ARROW_KEYS[code];
	if (direction !== undefined) {
		steerMenu(root, new Set([direction]));
		return true;
	}
	let current = document.activeElement;
	if (code !== "Enter" || !(current instanceof HTMLInputElement)) return false;
	if (current.type !== "range") current.click();
	return true;
}
