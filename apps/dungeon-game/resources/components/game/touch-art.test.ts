/**
 * Every control of a touch screen is a whole drawing of its size, lets the game show through, and
 * changes with what the player does to it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Drawing } from "./item-art";

import {
	attackIcon,
	beltButton,
	CHARGE_STEPS,
	COUNT_PLACE,
	shieldIcon,
	stickKnob,
	stickRing,
	STICK_SIZES,
	TOUCH_ICONS,
	TOUCH_SIZES,
	touchButton,
} from "./touch-art";

const SWORDS = ["iron", "steel", "orichalcum"] as const;

const SHIELDS = ["wood", "iron", "steel"] as const;

/** Checks that a drawing is a square of a size and knows every color it uses. */
function expectSquare({ grid, palette }: Drawing, size: number): void {
	expect(grid.map((row) => row.length)).toEqual(Array.from({ length: size }, () => size));
	let keys = [...new Set(grid.join("").replaceAll(".", ""))];
	expect(keys.filter((key) => palette[key] === undefined)).toEqual([]);
}

/** Tells two drawings apart by the color of each pixel. */
function pixelsOf({ grid, palette }: Drawing): string {
	return Array.from(grid.join(""), (key) => palette[key] ?? "").join();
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
			let { grid, palette } = touchButton({ size: "medium", state });
			expect(palette[grid[middle]![middle]!]).toMatch(/^#[0-9a-f]{8}$/);
		}
	});

	test("the attack fits inside its button with every sword and without one", () => {
		let icons = SWORDS.map((material) => attackIcon({ material, condition: 1 }, "tan"));
		for (let icon of [...icons, attackIcon(null, "tan")]) {
			expect(icon.grid.length).toBeLessThan(TOUCH_SIZES.large);
			expectSquare(icon, icon.grid.length);
		}
		expect(new Set(icons.map(pixelsOf)).size).toBe(3);
	});

	test("the shield shows its material", () => {
		let icons = SHIELDS.map((material) => shieldIcon({ material, condition: 1 }));
		expect(new Set(icons.map(pixelsOf)).size).toBe(3);
	});

	test("a charge goes around in steps, and shows when it is ready", () => {
		let at = (charge: number) => pixelsOf(touchButton({ size: "large", charge }));
		let steps = Array.from({ length: CHARGE_STEPS + 1 }, (_, step) => at(step / CHARGE_STEPS));
		expect(new Set(steps).size).toBe(CHARGE_STEPS + 1);
		expect(at(0.5 / CHARGE_STEPS)).toBe(at(0));
		expect(at(0.999)).not.toBe(at(1));
	});

	test("the belt leaves the place of its number clear", () => {
		for (let item of ["potion", "stone"] as const) {
			let button = beltButton(item);
			expectSquare(button, TOUCH_SIZES.medium);
			let { height, width, x, y } = COUNT_PLACE;
			let place = button.grid.slice(y, y + height).map((row) => row.slice(x, x + width));
			let colors = new Set(Array.from(place.join(""), (key) => button.palette[key]));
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
