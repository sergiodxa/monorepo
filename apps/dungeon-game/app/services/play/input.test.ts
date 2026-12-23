/**
 * Keyboard and gamepad give the same controls, a diagonal is no faster than a straight line, and a
 * quick tap is never lost between two frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { Input, PAD, readKeys, readPad, isMenuKey } from "./input";
import { layTouch } from "./touch";

/** A gamepad with some buttons down and the stick at a point. */
function pad(down: number[], x = 0, y = 0) {
	return {
		axes: [x, y],
		buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: down.includes(index) })),
	};
}

test("both devices reach every button", () => {
	let keys = readKeys(new Set(["KeyS", "KeyA", "KeyD", "ShiftLeft", "KeyF", "KeyR", "ArrowRight"]));
	let buttons = readPad(pad([PAD.l1, PAD.r1, PAD.cross, PAD.l2, PAD.r2, PAD.right], 1));

	expect(keys).toEqual(buttons);
	expect(keys).toEqual({
		move: { x: 1, y: 0 },
		attack: true,
		block: true,
		dodge: true,
		run: true,
		item: true,
		swap: true,
	});
});

test("the sword is on the right shoulder, away from the thumb that moves", () => {
	expect(readPad(pad([PAD.r1]))).toMatchObject({ attack: true, block: false });
	expect(readPad(pad([PAD.l1]))).toMatchObject({ attack: false, block: true });
});

test("a diagonal is as fast as a straight line", () => {
	let { move } = readKeys(new Set(["ArrowUp", "ArrowRight"]));

	expect(Math.hypot(move.x, move.y)).toBeCloseTo(1);
});

test.each([PAD.left, PAD.right])("arrow %i changes the belt's item without walking", (arrow) => {
	expect(readPad(pad([arrow]))).toMatchObject({ move: { x: 0, y: 0 }, swap: true });
});

test("the arrows up and down do nothing while playing", () => {
	expect(readPad(pad([PAD.up]))).toEqual(readPad(pad([])));
	expect(readPad(pad([PAD.down]))).toEqual(readPad(pad([])));
});

test("the keyboard's arrows walk and leave the belt alone", () => {
	expect(readKeys(new Set(["ArrowLeft"]))).toMatchObject({ move: { x: -1, y: 0 }, swap: false });
});

test("a stick at rest does not move", () => {
	expect(readPad(pad([], 0.1, -0.15)).move).toEqual({ x: 0, y: 0 });
	expect(readPad(pad([], 0, -0.6)).move).toEqual({ x: 0, y: -0.6 });
});

describe("Input", () => {
	test("a tap counts until a step has seen it", () => {
		let input = new Input();
		input.press("KeyS");
		input.release("KeyS");

		expect(input.read(null).controls.attack).toBe(true);
		expect(input.read(null).controls.attack).toBe(true);
		input.consume();
		expect(input.read(null).controls.attack).toBe(false);
	});

	test("answers which keys are the game's", () => {
		let input = new Input();

		expect(input.press("ArrowUp")).toBe(true);
		expect(input.press("KeyT")).toBe(false);
	});

	test("the last device used is the one the page names", () => {
		let input = new Input();
		expect(input.read(pad([PAD.options])).pressed).toEqual(new Set([PAD.options]));
		expect(input.device).toBe("gamepad");
		expect(input.read(pad([PAD.options])).pressed.size).toBe(0);

		input.press("ArrowLeft");
		expect(input.device).toBe("keyboard");
	});
});

describe("the screen", () => {
	let layout = layTouch({ width: 667, height: 375, upright: false, peaceful: false, unit: 1.5 });

	test("works together with the keyboard", () => {
		let input = new Input();
		input.touch.arrange(layout);
		input.press("ArrowRight");
		input.touch.press(1, layout.buttons.get("attack")!);

		expect(input.read(null).controls).toMatchObject({ move: { x: 1, y: 0 }, attack: true });
	});

	test("letting go of everything lets go of the fingers too", () => {
		let input = new Input();
		input.touch.arrange(layout);
		input.touch.press(1, layout.buttons.get("block")!);
		input.clear();

		expect(input.read(null).controls.block).toBe(false);
	});

	test("a tap waits for a step of the game", () => {
		let input = new Input();
		input.touch.arrange(layout);
		input.touch.press(1, layout.buttons.get("dodge")!);
		input.touch.lift(1);

		expect(input.read(null).controls.dodge).toBe(true);
		input.consume();
		expect(input.read(null).controls.dodge).toBe(false);
	});
});

test("the menu has a key besides Escape, which no action uses", () => {
	let input = new Input();

	expect(["Escape", "KeyQ"].every(isMenuKey)).toBe(true);
	expect(isMenuKey("KeyA")).toBe(false);
	expect(input.press("KeyQ")).toBe(false);
});
