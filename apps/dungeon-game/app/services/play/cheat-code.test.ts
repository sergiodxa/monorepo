/**
 * The sequences of the title, pressed on each kind of device.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { describe, expect, test } from "vitest";

import type { CodePress } from "./cheat-code";

import { CHEAT_CODE, CheatCode, GAUGE_CODE, pressOfFinger, pressOfKey } from "./cheat-code";
import { PAD } from "./input";

/** Hears presses one after another, and answers what the last one did. */
function hearAll(code: CheatCode, presses: ReadonlyArray<CodePress | null>): boolean {
	return presses.map((press) => code.hear(press)).at(-1)!;
}

describe("the sequence", () => {
	test("opens with its last press and no sooner", () => {
		let code = new CheatCode();
		expect(CHEAT_CODE.map((press) => code.hear(press))).toEqual([
			...Array.from({ length: 9 }, () => false),
			true,
		]);
		expect(code.hear("a")).toBe(false);
	});

	test("forgives presses before it, and starts over after one in the middle", () => {
		expect(hearAll(new CheatCode(), ["up", "left", "up", ...CHEAT_CODE])).toBe(true);
		let broken = [...CHEAT_CODE.slice(0, 5), null, ...CHEAT_CODE.slice(5)];
		expect(hearAll(new CheatCode(), broken)).toBe(false);
	});

	test("reads the keys by their letter", () => {
		let keys = "ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight B a";
		expect(hearAll(new CheatCode(), keys.split(" ").map(pressOfKey))).toBe(true);
		expect(pressOfKey("Enter")).toBeNull();
	});

	test("reads the buttons of the gamepad", () => {
		let { circle, cross, down, left, right, up } = PAD;
		let code = new CheatCode();
		let heard = [up, up, down, down, left, right, left, right, circle, cross].map((button) =>
			code.hearPad(new Set([button])),
		);
		expect(heard.at(-1)).toBe(true);
	});

	test("reads swipes and two touches of a finger", () => {
		let at = { x: 100, y: 100 };
		let swipes = [
			{ x: 104, y: 50 },
			{ x: 97, y: 60 },
			{ x: 100, y: 150 },
			{ x: 110, y: 140 },
			{ x: 50, y: 95 },
			{ x: 150, y: 110 },
			{ x: 60, y: 100 },
			{ x: 140, y: 100 },
			{ x: 102, y: 101 },
			{ x: 99, y: 104 },
		];
		expect(
			hearAll(
				new CheatCode(),
				swipes.map((to) => pressOfFinger(at, to)),
			),
		).toBe(true);
		expect(pressOfFinger(at, { x: 116, y: 100 })).toBeNull();
	});
});

test("neither sequence ends inside of the other, whatever was pressed before", () => {
	let [cheats, gauge] = [new CheatCode(), new CheatCode(GAUGE_CODE)];
	let presses = [...CHEAT_CODE, ...GAUGE_CODE, ...CHEAT_CODE];
	let heard = presses.map((press) => [cheats.hear(press), gauge.hear(press)]);

	expect(heard.flatMap(([isWhole], index) => (isWhole ? [index] : []))).toEqual([9, 29]);
	expect(heard.flatMap(([, isWhole], index) => (isWhole ? [index] : []))).toEqual([19]);
});
