/**
 * A held stick moves a menu one step at a time, like the arrows do, and never carries a walk into it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { directionOf, MenuPad, nextStop } from "./focus";
import { PAD } from "./input";

/** A gamepad with its left stick at a point and some buttons down. */
function pad(x: number, y: number, down: number[] = []) {
	return {
		axes: [x, y],
		buttons: Array.from({ length: 16 }, (_, index) => ({ pressed: down.includes(index) })),
	};
}

const NOTHING: ReadonlySet<number> = new Set();

describe("directionOf", () => {
	test.each([
		[0, -1, PAD.up],
		[0.2, 0.9, PAD.down],
		[-0.8, 0.5, PAD.left],
		[0.7, 0.1, PAD.right],
		[0.3, 0.3, null],
	])("a stick at %d, %d points to %s", (x, y, direction) => {
		expect(directionOf(pad(x, y))).toBe(direction);
	});

	test("the arrows win over the stick", () => {
		expect(directionOf(pad(1, 0, [PAD.up]))).toBe(PAD.up);
	});

	test("a stick shaking around the edge stays on one direction", () => {
		expect(directionOf(pad(0, 0.45), PAD.down)).toBe(PAD.down);
		expect(directionOf(pad(0, 0.45))).toBeNull();
	});
});

describe("MenuPad", () => {
	test("moves once, waits, and then repeats while the stick is held", () => {
		let menu = new MenuPad();
		let moves = Array.from({ length: 40 }, () => menu.read(pad(0, 1), NOTHING, 1 / 60).size);

		expect(moves[0]).toBe(1);
		expect(moves.slice(1, 23).every((count) => count === 0)).toBe(true);
		expect(moves.slice(23).filter((count) => count === 1).length).toBeGreaterThanOrEqual(2);
	});

	test("moves again as soon as the stick comes back and leans", () => {
		let menu = new MenuPad();
		menu.read(pad(0, 1), NOTHING, 1 / 60);
		menu.read(pad(0, 0), NOTHING, 1 / 60);

		expect(menu.read(pad(0, 1), NOTHING, 1 / 60)).toEqual(new Set([PAD.down]));
	});

	test("an arrow counts once although the input also reports it", () => {
		let menu = new MenuPad();

		expect(menu.read(pad(0, 0, [PAD.down]), new Set([PAD.down]), 1 / 60)).toEqual(
			new Set([PAD.down]),
		);
		expect(menu.read(pad(0, 0, [PAD.down]), NOTHING, 1 / 60).size).toBe(0);
	});

	test("keeps the other buttons", () => {
		expect(new MenuPad().read(pad(0, 0), new Set([PAD.cross]), 1 / 60)).toEqual(
			new Set([PAD.cross]),
		);
	});

	test("a walk held into a menu moves nothing until it is released", () => {
		let menu = new MenuPad();
		menu.hush(pad(0, 1));

		expect(menu.read(pad(0, 1), NOTHING, 5).size).toBe(0);
		menu.read(pad(0, 0), NOTHING, 1 / 60);
		expect(menu.read(pad(0, 1), NOTHING, 1 / 60).size).toBe(1);
	});
});

test("the focus starts at the first stop and stays inside the ends", () => {
	expect(nextStop(-1, 1, 3)).toBe(0);
	expect(nextStop(0, 1, 3)).toBe(1);
	expect(nextStop(2, 1, 3)).toBe(2);
	expect(nextStop(0, -1, 3)).toBe(0);
});
