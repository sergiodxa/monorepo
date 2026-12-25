/**
 * A body somebody searched, on its feet again: the same adventurer who lay there, gray and with a cold
 * light in the eyes, who walks with their head fallen to a side and strikes with whatever was on them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { HeroFrames } from "../hero";
import type { Grid, Palette } from "../sprite";

import { heroFrames, heroPalette } from "../hero";
import { fade, VICTIMS } from "../loot";

import type { CreatureDrawing, Moment } from "./creature";
import type { Point } from "./figure";

import { drawArm, drawWeapon, gripOf } from "./bosses/forerunner";
import { ball, choose, Figure, pixels, reach, rod } from "./figure";
import { drawRoundShield } from "./human";

/** The upper left corner of the character's drawing in the figure, and the figure's feet. */
const CORNER: Point = [18, 14];
const FEET: Point = [26, 38];

/** The rows of the character that are their head, and the column of their neck. */
const HEAD = { rows: 13, neck: 8 } as const;

/** The rows left out of one on their knees. */
const KNEE = { from: 19, to: 22 } as const;

/** How much of its color a body has lost. */
const PALLOR = 0.42;

/** The keys the clothes and the hair of each adventurer are drawn with, apart from the others'. */
const FRAMES = VICTIMS.map(({ look, outfit }): HeroFrames => heroFrames(look, outfit));

/** The keys of the character's own drawing, by the ones they take here for each of the adventurers. */
const KEYS = VICTIMS.map(({ look, outfit }, who) => {
	let keys = Object.keys(heroPalette(look, outfit));
	return new Map(
		keys.map((key, index) => [key, String.fromCodePoint(0x4e00 + who * 256 + index)] as const),
	);
});

/** A drawing of one of the adventurers in keys only they have, with a light deep in each socket. */
function owned(grid: Grid, who: number): string[] {
	let keys = KEYS[who]!;
	return grid.map((row) =>
		Array.from(row, (key) => {
			if (key === "w") return "o";
			return key === "e" ? "x" : (keys.get(key) ?? key);
		}).join(""),
	);
}

/** The frame of the character for a moment, and how far it dips. */
function bodyOf(frames: HeroFrames, { frame, pose, view }: Moment): { grid: Grid; dip: number } {
	if (pose === "walk") return { grid: frames.walk[view][frame]!, dip: frame % 2 };
	if (pose === "attack") return { grid: frames.strike[view][0]!, dip: 1 };
	if (pose === "idle" && frame === 0) return { grid: frames.walk[view][0]!, dip: 0 };
	let guard = frames.guard[view][0]!;
	if (pose !== "yield") return { grid: guard, dip: 1 };
	return { grid: guard.filter((_, row) => row < KNEE.from || row >= KNEE.to), dip: 1 };
}

/** A sword as wide as a hand, with a bite out of its edge. */
function drawHeavyBlade(figure: Figure, hand: Point, angle: number): void {
	figure.draw(rod(hand, angle, 3, 18, 2.4, "67"));
	figure.mark(rod(hand, angle, 5, 16, 0.5, "5"), ball(...reach(hand, angle, 12), 0.9, 0.9, "o"));
	figure.draw(rod(hand, angle, -3.4, 2, 0.9, "45"));
	figure.draw(rod(reach(hand, angle, 3), angle + 90, -4, 4, 1, "45"));
}

/** A crooked staff, with a stone at its end that lights as a spell gathers. */
function drawStaff(figure: Figure, hand: Point, angle: number, thrust: number): void {
	let top = reach(hand, angle, 13);
	figure.draw(rod(hand, angle, -8, 12, 1, "45"));
	if (thrust !== 0) figure.mark(ball(top[0], top[1], 4.4, 4.4, "x"));
	figure.draw(ball(top[0], top[1], 2.6, 2.6, thrust === 0 ? "67" : "6x"));
}

/** Draws what the hand holds. */
function drawArms(figure: Figure, hand: Point, angle: number, moment: Moment): void {
	let { thrust, weapon } = moment;
	if (weapon === "heavy-sword") drawHeavyBlade(figure, hand, angle);
	else if (weapon === "staff") drawStaff(figure, hand, angle, thrust);
	else drawWeapon(figure, hand, angle, { ...moment, phase: 0 });
}

/** Draws them curled up in a roll, a quarter of a turn in each frame. */
function drawRoll({ frame, view }: Moment, frames: HeroFrames, who: number): Figure {
	let figure = new Figure(52, 52);
	let grid: string[] = owned(frames.roll[view][0]!.slice(5), who);
	for (let quarter = 0; quarter < (view === "up" ? (4 - frame) % 4 : frame); quarter++) {
		let last = grid;
		grid = Array.from({ length: last[0]!.length }, (_, x) =>
			last.map((_row, y) => Array.from(last[last.length - 1 - y]!)[x]!).join(""),
		);
	}
	let left = Math.round(FEET[0] - grid[0]!.length / 2);
	figure.head(FEET, () => figure.stamp(grid, left, FEET[1] - grid.length + 1));
	return figure;
}

/** Draws the body and then its head over it, which hangs to a side and sways as it walks. */
function drawFigure(figure: Figure, grid: Grid, moment: Moment, dip: number): void {
	let { isHurt, isTired, step, view } = moment;
	let kneels = moment.pose === "yield" ? KNEE.to - KNEE.from : 0;
	let [x, y]: Point = [CORNER[0], CORNER[1] + kneels];
	figure.stamp(
		grid.map((row, index) => (index < HEAD.rows - 1 + dip ? ".".repeat(row.length) : row)),
		x,
		y,
	);
	figure.mark(
		pixels(["R.", "RR", ".R"], x + (view === "side" ? 8 : 5), y + 16 + dip),
		pixels(["R"], x + 10, y + 19),
	);
	let hangs = isTired || isHurt ? 2 : 1;
	let side = (view === "up" ? -1 : 1) + Math.round(step);
	figure.head([x + HEAD.neck, y + HEAD.rows + dip], () => {
		figure.stamp(grid.slice(0, HEAD.rows + dip), x + side, y + hangs);
		if (view !== "up") figure.mark(pixels(["R", "R"], x + side + 9, y + hangs + 5));
	});
}

/** Draws one of the risen in a moment; its phase is which of the adventurers it was. */
function drawRisen(moment: Moment): Figure {
	let who = moment.phase % VICTIMS.length;
	let frames = FRAMES[who]!;
	let { isBare, pose, thrust, view, weapon } = moment;
	if (pose === "roll") return drawRoll(moment, frames, who);
	let figure = new Figure(52, 52);
	let { dip, grid } = bodyOf(frames, moment);
	let kneels = pose === "yield" ? KNEE.to - KNEE.from : 0;
	let { angle, hand } = gripOf({ ...moment, phase: 0 }, dip + kneels);
	let isRaised = pose === "signal" && weapon !== "bow";
	let [x, y]: Point = [CORNER[0], CORNER[1] + dip + kneels];
	if (view === "up" || isRaised) drawArms(figure, hand, angle, moment);
	drawFigure(figure, owned(grid, who), moment, dip);
	if (isRaised) {
		let shoulder: Point = [x + { down: 2.5, side: 7, up: 13.5 }[view], y + 16];
		drawArm(figure, shoulder, hand, 0);
	} else if (view !== "up") {
		drawArms(figure, hand, angle, moment);
		if (view === "down") figure.draw(ball(hand[0], hand[1], 1.6, 1.6, "sS"));
		else drawArm(figure, [x + 8, y + 16], hand, 0);
	}
	if (isBare || view === "up") return figure;
	let isUp = pose === "guard";
	let across = choose(14, [isUp && view === "side", 17], [isUp, 9], [view === "side", 12]);
	let lift = thrust > 0 ? 1 : 0;
	drawRoundShield(figure, [x + across, y + 18 - lift], isUp ? "down" : view, "yyY");
	return figure;
}

/** The colors every risen body shares: dead skin, dry blood, rust and the light in the eyes. */
const SHARED: Palette = {
	o: "#1d1626",
	x: "#a8f0c0",
	s: "#a8b09c",
	S: "#74806c",
	v: "#6c6470",
	V: "#443e4c",
	y: "#94765c",
	Y: "#5c4840",
	R: "#582430",
	"4": "#7c6450",
	"5": "#4c4038",
	"6": "#c0c0b4",
	"7": "#8c7c70",
	"8": "#a49c90",
};

/** The colors of the three, each adventurer's own gone gray. */
const PALETTE: Palette = {
	...SHARED,
	...Object.fromEntries(
		VICTIMS.flatMap(({ look, outfit }, who) =>
			Object.entries(heroPalette(look, outfit)).map(([key, color]) => {
				let shared = key === "s" || key === "S" || key === "o" ? SHARED[key]! : null;
				return [KEYS[who]!.get(key)!, shared ?? fade(color, PALLOR)];
			}),
		),
	),
};

/** Somebody who fell here, up again. Each body is one person, so it has one coat. */
export const risen: CreatureDrawing = {
	width: 52,
	height: 52,
	feet: FEET,
	shadow: 1,
	rest: "side",
	extras: ["roll", "guard", "yield"],
	draw: drawRisen,
	palettes: { common: PALETTE, strong: PALETTE, rare: PALETTE, "rare-strong": PALETTE },
};
