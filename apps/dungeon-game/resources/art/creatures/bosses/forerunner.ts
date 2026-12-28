/**
 * The one who went before: the character's own figure with long platinum hair, in a
 * black robe lined in emerald, with the weapon of their god. The robe and half the cape go with the second
 * wound, while the weapon starts to shine.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Likeness } from "~/app/services/game/look";

import { DEFAULT_LOOK } from "~/app/services/game/look";

import type { Outfit } from "../../hero";
import type { HeroFrames } from "../../hero";
import type { Grid, Palette } from "../../sprite";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { heroFrames, heroPalette } from "../../hero";
import { flip } from "../../sprite";
import { drawBow } from "../biped";
import { ball, choose, Figure, flat, limb, pixels, reach, rod } from "../figure";
import { drawSip } from "../human";

const LOOK: Likeness = {
	...DEFAULT_LOOK,
	hair: "long",
	hairColor: "blond",
	eyes: "gray",
	skin: "pale",
	cloth: "green-silver",
	paint: null,
};

/** What is worn in each phase of the fight. */
const OUTFITS: ReadonlyArray<Outfit> = [
	{ head: null, body: "orichalcum", feet: "orichalcum" },
	{ head: null, body: "orichalcum", feet: "orichalcum" },
	{ head: null, body: null, feet: "orichalcum" },
];

/** The frames of each phase, drawn the first time they are asked for. */
const FRAMES = new Map<number, HeroFrames>();

/** The character's frames in the outfit of a phase. */
function framesOf(phase: number): HeroFrames {
	let frames = FRAMES.get(phase) ?? heroFrames(LOOK, OUTFITS[phase]!);
	FRAMES.set(phase, frames);
	return frames;
}

/** Where the figure of the character goes: its upper left corner and its feet. */
const CORNER: Point = [18, 14];
const FEET: Point = [26, 38];

/** The rows of the character that are their head, and the column of their neck. */
const HEAD = { rows: 13, neck: 8 } as const;

/** A torn cape behind the shoulders, black from behind and emerald where its lining shows. */
function drawCape(figure: Figure, { frame, phase, step, view }: Moment, dip: number): void {
	let [x, y]: Point = [FEET[0], 29 + dip];
	let wave = (frame % 2) + step;
	let long = phase === 2 ? 5 : 9;
	let [light, dark] = view === "up" ? ["x", "X"] : ["2", "3"];
	if (view === "side") {
		figure.draw(
			flat(
				[
					[x - 1, y],
					[x - 5, y + 1],
					[x - 9 - wave, y + long],
					[x - 6, y + long - 2],
					[x - 4 - wave, y + long + 0.4],
					[x - 1, y + long - 2],
				],
				light!,
			),
			flat(
				[
					[x - 1, y],
					[x - 3, y + 1],
					[x - 5, y + long - 1],
					[x - 1, y + long - 2],
				],
				dark!,
			),
		);
		return;
	}
	let hem: Point[] = [
		[x + 9, y + long - 1 + wave],
		[x + 6, y + long - 3],
		[x + 3, y + long],
		[x, y + long - 2],
		[x - 4, y + long],
		[x - 6, y + long - 2],
		[x - 9, y + long - 1 - wave],
	];
	figure.draw(
		flat([[x - 6, y], [x + 6, y], ...hem], light!),
		flat(
			[
				[x + 2, y],
				[x + 6, y],
				[x + 9, y + long - 1 + wave],
				[x + 6, y + long - 3],
				[x + 3, y + long],
			],
			dark!,
		),
	);
	if (view === "up") {
		figure.mark(
			limb(
				[
					[x - 4, y + 1],
					[x - 6, y + long - 3],
				],
				0.6,
				0.6,
				"2",
			),
			pixels(["o", "o"], x + 1, y + long - 4),
		);
	}
}

/** The length of the hair, behind the shoulders or down over them, which swings with each step. */
function drawHair(figure: Figure, { frame, pose, step, view }: Moment, dip: number): void {
	let [x, y]: Point = [CORNER[0] + HEAD.neck, CORNER[1] + HEAD.rows + dip];
	let swing = (frame % 2) + step;
	if (view === "side") {
		figure.draw(
			limb(
				[
					[x - 4, y - 3],
					[x - 6, y + 4],
					[x - 7 - swing, y + 9],
				],
				3,
				1,
				"hH",
			),
		);
		return;
	}
	if (view === "up") {
		figure.draw(
			limb(
				[
					[x - 3.4, y - 2],
					[x - 3.6, y + 9 + swing],
				],
				3,
				1.4,
				"h",
			),
			limb(
				[
					[x + 3.4, y - 2],
					[x + 3.6, y + 10 - swing],
				],
				3,
				1.4,
				"h",
			),
			limb(
				[
					[x, y - 2],
					[x, y + 11],
				],
				3.2,
				1.2,
				"h",
			),
		);
		figure.mark(pixels(["hhhhhhhhhhh", "hhhhhhhhhhh"], x - 5, y - 6));
		figure.mark(
			pixels(["H", "H", "H", "H", "H", "H"], x - 2, y + 2),
			pixels(["H", "H", "H", "H", "H"], x + 2, y + 1),
		);
		return;
	}
	let long = pose === "yield" ? 2 : 4;
	for (let side of [0, 1]) {
		let lock = [
			"ohhh.",
			"ohhH.",
			"ohhH.",
			"ohhH.",
			...Array.from({ length: long + (side === swing % 2 ? 1 : 0) }, () => "ohhHo"),
			".ohHo",
			"..oo.",
		];
		let at: Point = [CORNER[0] + side * 12, y - 4];
		figure.mark(pixels(side === 0 ? lock : flip(lock), ...at));
	}
}

/** The blade, long and silver at its guard, which shines in the last phase. */
function drawBlade(figure: Figure, hand: Point, angle: number, phase: number): void {
	if (phase === 2) figure.mark(rod(hand, angle, 3, 19, 2.8, "8"));
	figure.draw(rod(hand, angle, 3, 18, 1.4, phase === 2 ? "77" : "667"));
	figure.mark(rod(hand, angle, 4, 16, 0.5, phase === 2 ? "6" : "8"));
	figure.draw(rod(hand, angle, -2.4, 2, 0.8, "45"));
	figure.draw(rod(reach(hand, angle, 3), angle + 90, -3.4, 3.4, 0.9, "45"));
}

/** A spear as tall as its owner, held past its middle. */
function drawSpear(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	if (shines) figure.mark(rod(hand, angle, 11, 20, 2.8, "8"));
	figure.draw(rod(hand, angle, -11, 12, 0.8, "45"));
	let tip = reach(hand, angle, 12);
	figure.draw(
		flat(
			[reach(tip, angle + 90, 2.4), reach(tip, angle, 7), reach(tip, angle - 90, 2.4)],
			shines ? "7" : "6",
		),
	);
	figure.draw(rod(tip, angle + 90, -2.6, 2.6, 0.7, "45"));
}

/** A trident as tall as its owner: three points on a wide bar, the middle one the longest. */
function drawTrident(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	let neck = reach(hand, angle, 9);
	if (shines) figure.mark(rod(neck, angle, 0, 8, 5.4, "8"));
	figure.draw(rod(hand, angle, -11, 9, 0.8, "45"), rod(neck, angle + 90, -4.6, 4.6, 0.9, "45"));
	for (let side of [-1, 0, 1]) {
		let foot = reach(neck, angle + 90, side * 4);
		figure.draw(rod(foot, angle, 1, side === 0 ? 8 : 6, 0.7, shines ? "7" : "6"));
	}
}

/** Two cords from the hand to a leather pouch, with the stone looking out of it. */
function drawSling(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	let [x, y] = reach(hand, angle, 10);
	if (shines) figure.mark(ball(x, y, 4.6, 4.6, "8"));
	for (let side of [-1, 1]) {
		figure.draw(limb([hand, reach([x, y], angle + 90, side * 2.2)], 0.6, 0.6, "45"));
	}
	figure.draw(ball(x, y, 3, 3, "45"));
	figure.mark(ball(...reach([x, y], angle, 1), 1.8, 1.8, shines ? "78" : "67"));
}

/** A sharp ring by its rim, with leather where the hand takes it. */
function drawChakram(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	let [x, y] = reach(hand, angle, 5);
	if (shines) figure.mark(ball(x, y, 7.4, 7.4, "8"));
	let rim = Array.from({ length: 13 }, (_, index) => reach([x, y], angle + 180 + index * 30, 4.8));
	figure.draw(limb(rim, 1.1, 1.1, shines ? "77" : "667"));
	figure.mark(ball(...hand, 1.4, 1.4, "45"));
}

/** A war hammer with a silver band around its head. */
function drawHammer(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	let top = reach(hand, angle, 14);
	if (shines) figure.mark(rod(top, angle + 90, -8, 8, 5.4, "8"));
	figure.draw(rod(hand, angle, -4, 13, 1, "5"));
	figure.draw(rod(top, angle + 90, -5.4, 5.4, 3.8, shines ? "67" : "77"));
	figure.mark(rod(top, angle + 90, -1.2, 1.2, 3.6, "4"));
}

/** A short blade for one hand. */
function drawDagger(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	if (shines) figure.mark(rod(hand, angle, 2, 11, 2.4, "8"));
	figure.draw(rod(hand, angle, 2, 10, 1.2, shines ? "77" : "667"));
	figure.draw(
		rod(hand, angle, -2, 1.6, 0.8, "45"),
		rod(reach(hand, angle, 2), angle + 90, -2.2, 2.2, 0.8, "45"),
	);
}

/** A sword for one hand, broader and shorter than the long one. */
function drawShortSword(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	if (shines) figure.mark(rod(hand, angle, 2, 15, 2.8, "8"));
	figure.draw(rod(hand, angle, 2, 14, 1.7, shines ? "77" : "667"));
	figure.mark(rod(hand, angle, 3, 11, 0.5, shines ? "6" : "8"));
	figure.draw(
		rod(hand, angle, -2.2, 1.8, 0.8, "45"),
		rod(reach(hand, angle, 2.4), angle + 90, -2.8, 2.8, 0.9, "45"),
	);
}

/** A scepter with a stone at its end, which lights up in the last phase. */
function drawScepter(figure: Figure, hand: Point, angle: number, shines: boolean): void {
	let [x, y] = reach(hand, angle, 14);
	if (shines) figure.mark(ball(x, y, 5, 5, "8"));
	figure.draw(rod(hand, angle, -5, 12, 0.9, "45"), ball(x, y, 3, 3, shines ? "78" : "67"));
	figure.mark(rod(reach(hand, angle, 11), angle + 90, -2, 2, 0.6, "4"));
}

/** An armored glove, larger than the hand in it. */
function drawGlove(figure: Figure, [x, y]: Point, shines: boolean): void {
	if (shines) figure.mark(ball(x, y, 5, 5, "8"));
	figure.draw(ball(x, y, 3.3, 3.1, "45"));
	figure.mark(pixels(["6.6"], x - 1.5, y - 1));
}

/** An open hand, with the light of a spell in it once the last phase begins. */
function drawPalm(figure: Figure, [x, y]: Point, shines: boolean): void {
	if (shines) figure.mark(ball(x, y - 2, 4, 4, "8"), ball(x, y - 2, 2, 2, "7"));
	figure.draw(ball(x, y, 1.6, 1.6, "sS"));
}

/** Draws whatever weapon the hand holds; its edge shines in the last phase. */
export function drawWeapon(figure: Figure, hand: Point, angle: number, moment: Moment): void {
	let { phase, thrust, weapon } = moment;
	let shines = phase === 2;
	if (weapon === "spear") drawSpear(figure, hand, angle, shines);
	else if (weapon === "trident") drawTrident(figure, hand, angle, shines);
	else if (weapon === "sling") drawSling(figure, hand, angle, shines);
	else if (weapon === "chakram") drawChakram(figure, hand, angle, shines);
	else if (weapon === "hammer") drawHammer(figure, hand, angle, shines);
	else if (weapon === "dagger") drawDagger(figure, hand, angle, shines);
	else if (weapon === "short-sword") drawShortSword(figure, hand, angle, shines);
	else if (weapon === "scepter") drawScepter(figure, hand, angle, shines);
	else if (weapon === "cestus") drawGlove(figure, hand, shines);
	else if (weapon === "fists") drawPalm(figure, hand, shines);
	else if (weapon === "bow") {
		let drawn = thrust < 0 ? -thrust : 0;
		drawBow(figure, hand, angle, drawn, 9, {
			wood: "45",
			string: shines ? "8" : "6",
			arrow: shines ? "8" : "6",
		});
	} else drawBlade(figure, hand, angle, phase);
}

/** Turns a drawing by quarters to the right around its middle. */
function turned(grid: Grid, quarters: number): Grid {
	let rows = grid;
	for (let quarter = 0; quarter < quarters; quarter++) {
		let last = rows;
		rows = Array.from({ length: last[0]!.length }, (_, x) =>
			Array.from(last, (_row, y) => last[last.length - 1 - y]![x]!).join(""),
		);
	}
	return rows;
}

/** Draws them curled up in a roll, a quarter of a turn in each frame. */
function drawRoll({ frame, phase, view }: Moment): Figure {
	let figure = new Figure(52, 52);
	let curled = framesOf(phase).roll[view][0]!.slice(5);
	let grid = turned(curled, view === "up" ? (4 - frame) % 4 : frame);
	let left = Math.round(FEET[0] - grid[0]!.length / 2);
	figure.head(FEET, () => figure.stamp(grid, left, FEET[1] - grid.length + 1));
	return figure;
}

/** The rows of the character without its shins, for one who kneels. */
const KNEE = { from: 19, to: 22 } as const;

/** Writes the character and then their head over it, with the eyes shut for one who is hurt. */
function stampBody(
	figure: Figure,
	grid: Grid,
	[x, y]: Point,
	{ dip, isShut, view }: { dip: number; isShut: boolean; view: Moment["view"] },
): void {
	figure.stamp(grid, x, y);
	figure.head([x + HEAD.neck, y + HEAD.rows + dip], () => {
		figure.stamp(grid.slice(0, HEAD.rows + dip), x, y);
		if (!isShut) return;
		for (let eye of view === "side" ? [11] : [4, 10])
			figure.stamp(["ss", "oo"], x + eye, y + 10 + dip);
	});
}

/** Draws them on one knee with the weapon on the floor. */
function drawYield(moment: Moment): Figure {
	let { frame, view } = moment;
	let figure = new Figure(52, 52);
	let [x, y] = [CORNER[0], CORNER[1] + 3];
	let grid = framesOf(moment.phase).guard[view][0]!.filter(
		(_, row) => row < KNEE.from || row >= KNEE.to,
	);
	let floor: Point = view === "side" ? [x + 19, 38] : [x - 1, 39];
	drawWeapon(figure, floor, view === "side" ? 82 : 98, { ...moment, thrust: 0, phase: 0 });
	let cape = { ...moment, phase: 2 };
	if (view !== "up") drawCape(figure, cape, 3);
	if (view === "side") drawHair(figure, moment, 3);
	stampBody(figure, grid, [x, y], { dip: 0, isShut: view !== "up", view });
	if (view === "down") drawHair(figure, moment, 3);
	if (view === "up") drawCape(figure, cape, 3 - frame * 0.5);
	if (view === "up") drawHair(figure, moment, 3);
	if (view === "side") drawArm(figure, [x + 8, y + 16], [x + 13, y + 19], moment.phase);
	return figure;
}

/** A tall shield with a rising sun, dented. */
function drawShield(figure: Figure, [x, y]: Point, view: Moment["view"]): void {
	let wide = view === "side" ? 3 : 5;
	figure.draw(
		flat(
			[
				[x - wide, y - 6],
				[x, y - 7],
				[x + wide, y - 6],
				[x + wide, y + 2],
				[x, y + 7],
				[x - wide, y + 2],
			],
			"4",
		),
	);
	figure.mark(
		flat(
			[
				[x - wide + 1, y - 5],
				[x + wide - 1, y - 5],
				[x + wide - 1, y + 1.6],
				[x, y + 5.6],
				[x - wide + 1, y + 1.6],
			],
			"2",
		),
		ball(x, y + 0.5, wide * 0.56, 2.6, "4"),
		flat(
			[
				[x - wide + 1, y + 1],
				[x + wide - 1, y + 1],
				[x + wide - 1, y + 2],
				[x, y + 5.6],
				[x - wide + 1, y + 2],
			],
			"3",
		),
	);
	figure.mark(pixels(["o.", ".o"], x + wide - 2, y - 5), pixels(["o"], x - wide, y));
}

/** An arm in the sleeve of the robe from the shoulder to a hand of its own, for the poses the character lacks. */
export function drawArm(figure: Figure, from: Point, to: Point, phase: number): void {
	figure.draw(
		limb([from, to], 1.6, 1.4, phase === 2 ? "aA" : "vV"),
		ball(to[0], to[1], 1.7, 1.7, "sS"),
	);
}

/** The character's frame for a moment, and how far it dips. */
function bodyOf({ frame, phase, pose, view }: Moment): { grid: Grid; dip: number } {
	let frames = framesOf(phase);
	if (pose === "walk") return { grid: frames.walk[view][frame]!, dip: frame % 2 };
	if (pose === "attack") return { grid: frames.strike[view][0]!, dip: 1 };
	if (pose === "idle" && frame === 0) return { grid: frames.walk[view][0]!, dip: 0 };
	return { grid: frames.guard[view][0]!, dip: 1 };
}

/** Where the sword hand is in a moment, and the angle of the blade. */
export function gripOf(
	{ frame, isTired, pose, view, weapon }: Moment,
	dip: number,
): { hand: Point; angle: number } {
	let [x, y] = CORNER;
	let at = (dx: number, dy: number, angle: number): { hand: Point; angle: number } => ({
		hand: [x + dx, y + dy + dip],
		angle,
	});
	if (weapon === "bow") {
		let isAimed = pose === "signal" || pose === "attack";
		if (!isAimed) return { down: at(-2, 17, 270), side: at(16, 17, 90), up: at(18, 17, 90) }[view];
		return { down: at(9, 21, 180), side: at(18, 15, 90), up: at(8, 7, 0) }[view];
	}
	if (isTired) return { down: at(1, 13, 184), side: at(13, 13, 176), up: at(15, 13, 176) }[view];
	if (pose === "signal") {
		let late = frame === 1;
		return {
			down: at(-1, late ? 7 : 11, late ? 24 : -10),
			side: at(1, late ? 6 : 10, late ? -52 : -30),
			up: at(17, late ? 7 : 11, late ? -24 : 10),
		}[view];
	}
	if (pose === "attack") {
		let late = frame === 1;
		return {
			down: at(10, 19, late ? 176 : 232),
			side: at(14, 17, late ? 98 : 44),
			up: at(14, 14, late ? 6 : 58),
		}[view];
	}
	return { down: at(1.5, 18, -28), side: at(9, 18, 112), up: at(14.5, 18, 28) }[view];
}

/** Draws the one who went before in a moment. */
function drawForerunner(given: Moment): Figure {
	let moment = { ...given, phase: Math.min(2, given.phase) };
	let { isBare, isHurt, isTired, phase, pose, view, weapon } = moment;
	if (pose === "roll") return drawRoll(moment);
	if (pose === "yield") return drawYield(moment);
	let isDrinking = pose === "drink";
	let figure = new Figure(52, 52);
	let { dip, grid } = bodyOf(moment);
	let { angle, hand } = gripOf(moment, dip);
	let [x, y]: Point = [CORNER[0] + (isHurt && view === "side" ? -1 : 0), CORNER[1]];
	let isRaised = pose === "signal" && weapon !== "bow";
	let blade = (): void => {
		if (!isDrinking) drawWeapon(figure, hand, angle, moment);
	};
	if (view !== "up") drawCape(figure, moment, dip);
	if (view === "side") drawHair(figure, moment, dip);
	if (view === "up" || isRaised) blade();
	if (view === "up" && !isBare) drawShield(figure, [x, y + 19 + dip], view);
	let isShut = view !== "up" && (isHurt || isTired);
	stampBody(figure, grid, [x, y], { dip, isShut, view });
	if (phase < 2 && view !== "up")
		figure.mark(pixels(["V..", ".o."], x + 5, y + 16 + dip), pixels(["o"], x + 12, y + 15 + dip));
	if (view === "up") drawCape(figure, moment, dip);
	if (view !== "side") drawHair(figure, moment, dip);
	if (isRaised) {
		let shoulder: Point = [x + { down: 2.5, side: 7, up: 13.5 }[view], y + 16 + dip];
		drawArm(figure, shoulder, hand, phase);
	}
	if (isDrinking) {
		let isSide = view === "side";
		drawSip(
			figure,
			[x + (isSide ? 7 : 13), y + 17 + dip],
			[x + (isSide ? 14 : 9), y + 12 + dip],
			moment,
		);
	} else if (view !== "up" && !isRaised) {
		blade();
		if (view === "down") figure.draw(ball(hand[0], hand[1], 1.6, 1.6, "sS"));
		else drawArm(figure, [x + 8, y + 16 + dip], hand, phase);
	}
	if (view !== "up" && !isBare) {
		let isUp = pose === "guard";
		let across = choose(15, [isUp && view === "side", 17], [isUp, 9], [view === "side", 12]);
		drawShield(figure, [x + across, y + 18 + dip], isUp ? "down" : view);
	}
	return figure;
}

/** The colors of the figure, its cape and its blade. */
const PALETTE: Palette = {
	...heroPalette(LOOK, OUTFITS[0]!),
	l: "#fff8e4",
	h: "#f0dcb0",
	H: "#c8a078",
	b: "#3c9c74",
	a: "#24785a",
	A: "#17503e",
	u: "#5c5468",
	v: "#3a3444",
	V: "#25202e",
	t: "#3cb484",
	T: "#17503e",
	z: "#3cb484",
	Z: "#d8e0ec",
	j: "#6c5c64",
	k: "#443840",
	K: "#2a2228",
	x: "#3a3444",
	X: "#25202e",
	"2": "#24785a",
	"3": "#17503e",
	"4": "#d8e0ec",
	"5": "#7c88a0",
	"6": "#ffffff",
	"7": "#b8e8d0",
	"8": "#58d8a0",
};

/** The one who went before, who is a single person and has one coat. */
export const forerunner: CreatureDrawing = {
	width: 52,
	height: 52,
	feet: FEET,
	shadow: 1,
	rest: "side",
	extras: ["roll", "drink", "guard", "yield"],
	draw: drawForerunner,
	palettes: { common: PALETTE, strong: PALETTE, rare: PALETTE, "rare-strong": PALETTE },
};
