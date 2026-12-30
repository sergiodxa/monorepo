/**
 * The first touch of whoever was on the keys: the menu grows under the finger, and the button it landed on
 * is still the one that is pressed. A key still held from before a menu opened chooses nothing in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { Play } from "./play";

import { listen } from "./listeners";

let page: AbortController;
let pressed: string[];
let input: { device: string };

/** Adds a button that writes down when it is pressed. */
function addButton(name: string): HTMLButtonElement {
	let button = document.createElement("button");
	button.addEventListener("click", () => pressed.push(name));
	document.body.appendChild(button);
	return button;
}

/** Touches one button, and lifts the finger over another. */
function touch(down: Element, up: Element): void {
	down.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true }));
	up.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true }));
}

beforeEach(() => {
	page = new AbortController();
	pressed = [];
	input = { device: "keyboard" };
	let useDevice = (device: string) => (input.device = device);
	let screens = { isWayBack: () => false, holdByKey: () => false };
	let play = { input, screens, sounds: { unlock: vi.fn() }, useDevice };
	listen(play as unknown as Play, page.signal);
});

afterEach(() => {
	page.abort();
	document.body.replaceChildren();
});

test("the button the finger landed on is pressed, not the one that moved under it", () => {
	let [cheats, options] = [addButton("cheats"), addButton("options")];
	touch(cheats, options);
	expect(pressed).toEqual(["cheats"]);
	expect(input.device).toBe("touch");
});

test("a touch that lifts where it landed presses once, and later ones are left alone", () => {
	let [cheats, options] = [addButton("cheats"), addButton("options")];
	touch(cheats, cheats);
	touch(cheats, options);
	expect(pressed).toEqual(["cheats", "options"]);
});

test.each([" ", "Enter"])(
	"a %j still held from before a menu opened presses nothing in it",
	(key) => {
		let dialog = document.createElement("dialog");
		dialog.appendChild(addButton("leave"));
		document.body.appendChild(dialog);
		dialog.showModal();
		let press = (repeat: boolean): boolean => {
			let event = new KeyboardEvent("keydown", { key, repeat, bubbles: true, cancelable: true });
			document.activeElement!.dispatchEvent(event);
			return event.defaultPrevented;
		};
		expect(press(true)).toBe(true);
		expect(press(false)).toBe(false);
	},
);
