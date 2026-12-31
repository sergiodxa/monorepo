/**
 * Every control of a touch screen is a whole drawing of its size, lets the game show through, and
 * changes with what the player does to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { BELT_ITEMS } from "~/app/services/game/belt";

import type { Art } from "./bitmap";

import { flatOf } from "./bitmap";
import { weaponIcon } from "./loot-icons";
import {
	beltButton,
	CHARGE_STEPS,
	COUNT_PLACE,
	heldIcon,
	stickKnob,
	stickRing,
	STICK_SIZES,
	TOUCH_ICONS,
	TOUCH_SIZES,
	touchButton,
} from "./touch";

const SWORDS = ["iron", "steel", "orichalcum"] as const;

/** Checks that a drawing is a square of a size. */
function expectSquare(art: Art, size: number): void {
	let { height, width } = flatOf(art);
	expect([width, height]).toEqual([size, size]);
}

/** Tells two drawings apart by the color of each pixel. */
function pixelsOf(art: Art): string {
	return flatOf(art).toImage().data.join();
}

test.each(Object.entries(TOUCH_ICONS))("the icon to %s is whole", (_, icon) => {
	expectSquare(icon, 16);
});

describe("buttons", () => {
	test.each(["small", "medium", "large"] as const)(
		"a %s one looks different in each state",
		(size) => {
			let buttons = (["rest", "pressed", "off"] as const).map((state) =>
				touchButton({ size, state, icon: TOUCH_ICONS.pause }),
			);
			for (let button of buttons) expectSquare(button, TOUCH_SIZES[size]);
			expect(new Set(buttons.map(pixelsOf)).size).toBe(3);
		},
	);

	test("the face lets the game show through", () => {
		let middle = TOUCH_SIZES.medium / 2;
		for (let state of ["rest", "pressed", "off"] as const) {
			let { bitmap } = touchButton({ size: "medium", state });
			expect(bitmap.colors[bitmap.get(middle, middle)!]).toMatch(/^#[0-9a-f]{8}$/);
		}
	});

	test("a long sword grows and stays square, and the rest keep their size", () => {
		let icons = SWORDS.map((metal) => heldIcon(weaponIcon("long-sword", metal), true));
		for (let icon of icons) {
			let { height } = flatOf(icon);
			expect(height).toBeLessThan(TOUCH_SIZES.large);
			expectSquare(icon, height);
		}
		expect(new Set(icons.map(pixelsOf)).size).toBe(3);
		let bow = weaponIcon("bow", "iron");
		expect(heldIcon(bow, false)).toBe(bow);
	});

	test("a charge goes around in steps, and shows when it is ready", () => {
		let at = (charge: number) => pixelsOf(touchButton({ size: "large", charge }));
		let steps = Array.from({ length: CHARGE_STEPS + 1 }, (_, step) => at(step / CHARGE_STEPS));
		expect(new Set(steps).size).toBe(CHARGE_STEPS + 1);
		expect(at(0.5 / CHARGE_STEPS)).toBe(at(0));
		expect(at(0.999)).not.toBe(at(1));
	});

	test("the belt leaves the place of its number clear", () => {
		for (let item of BELT_ITEMS) {
			let button = beltButton(item);
			expectSquare(button, TOUCH_SIZES.medium);
			let { height, width, x, y } = COUNT_PLACE;
			let place = button.bitmap.crop({ x, y, width, height }).toImage();
			let colors = new Set(new Uint32Array(place.data.buffer));
			expect(colors.size).toBeLessThanOrEqual(2);
		}
	});
});

test("the stick changes when the character runs", () => {
	expectSquare(stickRing(false), STICK_SIZES.ring);
	expectSquare(stickKnob(false), STICK_SIZES.knob);
	expect(pixelsOf(stickRing(true))).not.toBe(pixelsOf(stickRing(false)));
	expect(pixelsOf(stickKnob(true))).not.toBe(pixelsOf(stickKnob(false)));
});
