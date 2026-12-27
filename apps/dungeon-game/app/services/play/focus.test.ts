/**
 * A held stick moves a menu one step at a time, like the arrows do, and never carries a walk into it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import { directionOf, MenuPad, neighborOf, nextStop } from "./focus";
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

describe("neighborOf", () => {
	/** A slot of ten by ten in a place of a grid. */
	let at = (column: number, row: number) => ({
		left: column * 11,
		right: column * 11 + 10,
		top: row * 11,
		bottom: row * 11 + 10,
	});
	/** Two rows of three slots, and a wide button under them. */
	let boxes = [at(0, 0), at(1, 0), at(2, 0), at(0, 1), at(1, 1), at(2, 1)];
	let button = { left: 0, right: 32, top: 30, bottom: 40 };

	test.each([
		["right", 0, 1],
		["down", 1, 4],
		["up", 5, 2],
		["left", 4, 3],
	] as const)("%s of slot %d is slot %d", (direction, from, to) => {
		expect(neighborOf(boxes, boxes[from]!, PAD[direction])).toBe(to);
	});

	test.each([
		["right", 6, 7],
		["left", 7, 6],
		["down", 1, 4],
		["up", 7, 4],
	] as const)("%s goes straight between slots that touch: from %d to %d", (direction, from, to) => {
		let touching = Array.from({ length: 9 }, (_, index) => {
			let [left, top] = [(index % 3) * 10, Math.floor(index / 3) * 10];
			return { left, right: left + 10, top, bottom: top + 10 };
		});
		expect(neighborOf(touching, touching[from]!, PAD[direction])).toBe(to);
	});

	test("stops at the ends, and reaches what is under the slots", () => {
		expect(neighborOf(boxes, boxes[2]!, PAD.right)).toBe(-1);
		expect(neighborOf([...boxes, button], boxes[5]!, PAD.down)).toBe(6);
		expect(neighborOf(boxes, button, PAD.up)).toBe(3);
	});
});
