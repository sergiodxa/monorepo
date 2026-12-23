/**
 * The controls of a touch screen: every button is large, apart from the next one and on the screen at
 * each size the game is played at, and the fingers walk, run, press and slide as thumbs do.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { Spot, TouchControl } from "./touch";

import { EDGE, isUpright, layTouch, panelHeight, TouchPad } from "./touch";

/** Phones and tablets held both ways, and the room Safari's bars leave on a phone. */
const SCREENS = [
	[667, 375],
	[844, 390],
	[734, 340],
	[756, 272],
	[390, 844],
	[375, 553],
	[1180, 820],
	[820, 1180],
] as const;

/** The controls on a screen of a size. */
function layoutOf(width: number, height: number, peaceful = false) {
	return layTouch({ width, height, upright: isUpright(width, height), peaceful, unit: 1.5 });
}

/** Fingers on a phone held sideways, with everything in its place. */
function phone(peaceful = false) {
	let layout = layoutOf(667, 375, peaceful);
	let pad = new TouchPad();
	pad.arrange(layout);
	return { pad, layout, at: (button: TouchControl) => layout.buttons.get(button)! };
}

/** The space between two round places. */
function gap(one: Spot, other: Spot): number {
	return Math.hypot(one.x - other.x, one.y - other.y) - one.radius - other.radius;
}

describe.each(SCREENS)("on a screen of %i by %i", (width, height) => {
	let layout = layoutOf(width, height);
	let spots = [...layout.buttons.values(), ...layout.spells];

	test("every button is at least 48 pixels wide", () => {
		expect(Math.min(...spots.map(({ radius }) => radius * 2))).toBeGreaterThanOrEqual(48);
	});

	test("the buttons and the places of the spells are apart from each other", () => {
		let gaps = spots.flatMap((spot, index) =>
			spots.slice(index + 1).map((other) => gap(spot, other)),
		);
		expect(Math.min(...gaps)).toBeGreaterThanOrEqual(11);
	});

	test("everything is on the screen, away from the sides Safari swipes from", () => {
		for (let { radius, x, y } of spots) {
			expect(x - radius).toBeGreaterThanOrEqual(EDGE);
			expect(x + radius).toBeLessThanOrEqual(width - EDGE);
			expect(y - radius).toBeGreaterThanOrEqual(0);
			expect(y + radius).toBeLessThanOrEqual(height - 8);
		}
	});

	test("the right thumb's buttons are on the right half", () => {
		for (let [name, { radius, x }] of layout.buttons) {
			if (name !== "pause") expect(x - radius).toBeGreaterThan(width / 2 - 12);
		}
	});

	test("held upright, the controls stay in their own area", () => {
		if (!isUpright(width, height)) return;
		let top = height - panelHeight(width, height);
		for (let { radius, y } of spots) expect(y - radius).toBeGreaterThanOrEqual(top);
		expect(layout.rest.y - layout.ring).toBeGreaterThanOrEqual(top);
	});
});

test("only the buttons that do something are there while the weapons are put away", () => {
	let { at, layout, pad } = phone(true);
	expect([...layout.buttons.keys()]).toEqual(["dodge", "pause"]);

	pad.press(1, phone().at("attack"));
	expect(pad.controls.attack).toBe(false);
	pad.press(2, at("dodge"));
	expect(pad.controls.dodge).toBe(true);
});

describe("the stick", () => {
	test("appears where the thumb lands and walks inside of its ring", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		expect(pad.stick?.origin).toEqual({ x: 140, y: 250 });
		expect(pad.controls.move).toEqual({ x: 0, y: 0 });

		pad.move(1, { x: 140 + layout.ring * 0.8, y: 250 });
		expect(pad.controls).toMatchObject({ move: { x: 1, y: 0 }, run: false });
	});

	test("goes slower the less it leans", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140, y: 250 - layout.ring * 0.3 });
		expect(pad.controls.move.y).toBeCloseTo(-0.5);
	});

	test("runs past the ring, and keeps running until the thumb is clearly back", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140 + layout.ring * 1.1, y: 250 });
		expect(pad.controls.run).toBe(true);
		pad.move(1, { x: 140 + layout.ring * 0.95, y: 250 });
		expect(pad.controls.run).toBe(true);
		pad.move(1, { x: 140 + layout.ring * 0.7, y: 250 });
		expect(pad.controls.run).toBe(false);
	});

	test("follows a thumb that goes far, so turning around is short", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140 + layout.ring * 3, y: 250 });
		let { at, origin } = pad.stick!;
		expect(at.x - origin.x).toBeCloseTo(layout.ring * 1.35);
		pad.move(1, { x: at.x - layout.ring * 2, y: 250 });
		expect(pad.controls.move.x).toBe(-1);
	});

	test("never leans more than one unit in a diagonal", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: 140, y: 200 });
		pad.move(1, { x: 140 + layout.ring, y: 200 + layout.ring });
		let { x, y } = pad.controls.move;
		expect(Math.hypot(x, y)).toBeCloseTo(1);
	});

	test("leaves the sides of the screen to the browser", () => {
		let { pad } = phone();
		expect(pad.press(1, { x: EDGE - 4, y: 250 })).toBe(false);
		expect(pad.stick).toBeNull();
	});
});

describe("the buttons", () => {
	test("press as soon as they are touched, and hold until the finger leaves", () => {
		let { at, pad } = phone();
		pad.press(1, at("attack"));
		pad.consume();
		expect(pad.controls.attack).toBe(true);
		pad.lift(1);
		expect(pad.controls.attack).toBe(false);
	});

	test("a tap shorter than a frame counts once", () => {
		let { at, pad } = phone();
		pad.press(1, at("dodge"));
		pad.lift(1);
		expect(pad.controls.dodge).toBe(true);
		pad.consume();
		expect(pad.controls.dodge).toBe(false);
	});

	test("a finger that slides to another one presses the new one only", () => {
		let { at, pad } = phone();
		pad.press(1, at("attack"));
		pad.consume();
		pad.move(1, at("block"));
		expect(pad.controls).toMatchObject({ attack: false, block: true });
	});

	test("a finger that slips a little keeps its button, and one that leaves lets it go", () => {
		let { at, pad } = phone();
		let { radius, x, y } = at("item");
		pad.press(1, at("item"));
		pad.consume();
		pad.move(1, { x: x + radius * 0.4, y: y - radius * 0.95 });
		expect(pad.controls.item).toBe(true);
		pad.move(1, { x: 340, y: 40 });
		expect(pad.controls.item).toBe(false);
	});

	test("walking, holding the shield and attacking work at once", () => {
		let { at, layout, pad } = phone();
		pad.press(1, { x: 140, y: 250 });
		pad.move(1, { x: 140, y: 250 + layout.ring * 0.8 });
		pad.press(2, at("block"));
		pad.press(3, at("attack"));
		pad.consume();
		expect(pad.controls).toMatchObject({ move: { x: 0, y: 1 }, block: true, attack: true });
		pad.lift(3);
		expect(pad.controls).toMatchObject({ move: { x: 0, y: 1 }, block: true, attack: false });
	});

	test("touching the belt over the game changes its item", () => {
		let { layout, pad } = phone();
		pad.press(1, { x: layout.belt!.left + 5, y: 10 });
		expect(pad.controls.swap).toBe(true);
	});

	test("the pause answers once, and only to a finger that lands on it", () => {
		let { at, pad } = phone();
		pad.press(1, at("pause"));
		expect(pad.takePause()).toBe(true);
		expect(pad.takePause()).toBe(false);
		pad.clear();
		pad.press(2, at("attack"));
		pad.move(2, at("pause"));
		expect(pad.takePause()).toBe(false);
	});

	test("a button that goes away lets go of the finger on it", () => {
		let { at, pad } = phone();
		pad.press(1, at("block"));
		pad.consume();
		pad.arrange(layoutOf(667, 375, true));
		expect(pad.controls.block).toBe(false);
	});
});

test("letting go of everything stops a thumb that is still on the screen", () => {
	let { at, layout, pad } = phone();
	pad.press(1, { x: 140, y: 250 });
	pad.move(1, { x: 140 + layout.ring, y: 250 });
	pad.press(2, at("attack"));
	pad.clear();
	pad.move(1, { x: 140 + layout.ring, y: 260 });
	expect(pad.controls).toMatchObject({ move: { x: 0, y: 0 }, attack: false, run: false });
});
