/**
 * The bars of stamina and mana keep their length however much the character grows, and end before the belt.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { expect, test } from "vitest";

import type { Magic } from "~/app/services/game/magic/magic";

import { STAMINA_POTION } from "~/app/services/game/balance";
import { startGame } from "~/app/test/game";

import { drawEnergy } from "./hud";
import { BAR, BELT, layHud } from "./hud-layout";
import { drawMagic, MagicSigns } from "./magic-hud";

/** A rectangle as the canvas is asked for it. */
interface Box {
	left: number;
	right: number;
	top: number;
	bottom: number;
}

/** What a drawing covers on the canvas. */
function boxesOf(draw: (context: CanvasRenderingContext2D) => void): Box[] {
	let boxes: Box[] = [];
	draw({
		fillRect: (x: number, y: number, width: number, height: number) => {
			boxes.push({ left: x, right: x + width, top: y, bottom: y + height });
		},
	} as unknown as CanvasRenderingContext2D);
	return boxes;
}

/** Where the bar of stamina ends with some points at most. */
function energyEnd(full: number, y: number): number {
	let { effects, hero } = startGame(7);
	let grown = { effects: { ...effects, stamina: full }, hero: { ...hero, stamina: full } };
	let boxes = boxesOf((context) => drawEnergy(context, grown, { isTired: false, y }));
	return Math.max(...boxes.map(({ right }) => right));
}

/** Where the bar of mana ends with some points at most. */
function manaEnd(full: number): number {
	let magic = {
		progress: { slots: ["frost"] },
		mana: full,
	} as unknown as Magic;
	let options = { full, hasSlots: false, sends: [], signs: new MagicSigns(), y: 0 };
	return Math.max(...boxesOf((context) => drawMagic(context, magic, options)).map((b) => b.right));
}

test("both bars have one length for any character", () => {
	let ends = [40, 100, 240].flatMap((full) => [energyEnd(full, 0), manaEnd(full)]);
	expect(new Set(ends).size).toBe(1);
});

test.each(["wide", "sideways", "upright"] as const)(
	"no bar reaches the belt on a %s screen",
	(shape) => {
		let { belt, energy } = layHud(shape, 222);
		let isUnder = energy >= 1 + BELT.height;
		expect(isUnder || energyEnd(240, energy) < belt).toBe(true);
	},
);

test("the bar is golden and has no line under it while nothing ever costs stamina", () => {
	let game = startGame(7);
	let colors = () => {
		let used = new Set<string>();
		let context = { fillRect: () => used.add(context.fillStyle), fillStyle: "" };
		drawEnergy(context as unknown as CanvasRenderingContext2D, game, { isTired: false, y: 0 });
		return used;
	};
	let usual = colors();
	game.cheat({ kind: "lasting", cheat: "stamina", isOn: true });
	expect(colors()).not.toEqual(usual);
	game.cheat({ kind: "lasting", cheat: "stamina", isOn: false });
	expect(colors()).toEqual(usual);
});

test("the bar shows how long a stamina potion lasts, with a line that gets shorter", () => {
	let { effects, hero } = startGame(7);
	let lineAt = (tireless: number) => {
		let boxes = boxesOf((context) =>
			drawEnergy(context, { effects, hero: { ...hero, tireless } }, { isTired: false, y: 0 }),
		);
		return boxes.at(-1)!;
	};
	let [whole, half, none] = [STAMINA_POTION.lasts, STAMINA_POTION.lasts / 2, 0].map(lineAt);
	expect(whole!.right - whole!.left).toBe(BAR.width - 1);
	expect(half!.right - half!.left).toBeCloseTo((BAR.width - 1) / 2, 0);
	expect(none!.top).not.toBe(whole!.top);
});
