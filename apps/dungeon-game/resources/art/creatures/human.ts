/**
 * What the creatures with a human shape share: the character's own head with other hair and skin, a
 * body of the same size, a skull for the dead, and the blades they carry.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hairstyle } from "~/app/services/game/look";

import { DEFAULT_LOOK } from "~/app/services/game/look";

import type { Grid } from "../sprite";

import { heroFrames } from "../hero";
import { flip } from "../sprite";

import type { Moment } from "./creature";
import type { Figure, Point, Tones } from "./figure";

import { ball, limb, pixels, rod } from "./figure";

/** The rows of the character's drawing that hold the head. */
const HEAD_ROWS = 14;

/** Bare clothes, which leave the head alone. */
const BARE = { head: null, body: null, feet: null } as const;

/** The heads drawn so far, by hairstyle and view. */
const HEADS = new Map<string, Grid>();

/** The character's head with a hairstyle, its eyes in the creature's own key. */
function headOf(hair: Hairstyle, view: Moment["view"]): Grid {
	let name = `${hair}-${view}`;
	let head = HEADS.get(name);
	if (head === undefined) {
		let frame = heroFrames({ ...DEFAULT_LOOK, hair }, BARE).walk[view][0]!;
		head = frame.slice(0, HEAD_ROWS).map((row) => row.replaceAll("e", "x"));
		HEADS.set(name, head);
	}
	return head;
}

/** The measures of a person, for a figure with its feet at a place. */
export function personAt([x, feet]: Point) {
	return {
		x,
		feet,
		leg: { length: 5, width: 1.8, apart: 2.7, tones: "ef", foot: "kK" },
		torso: { width: 5.4, height: 4.6, tones: "abc" },
		arm: { length: 6.2, width: 1.7, tones: "abc", hand: "sS" },
		neck: 7.4,
	} as const;
}

/** Draws a person's head around its middle, with its eyes shut when it hurts. */
export function drawHead(figure: Figure, [x, y]: Point, moment: Moment, hair: Hairstyle): void {
	let [left, top] = [Math.round(x - 8), Math.round(y - 7)];
	figure.stamp(headOf(hair, moment.view), left, top);
	if (!moment.isHurt || moment.view === "up") return;
	let shut = ["ss", "oo"];
	if (moment.view === "side") figure.stamp(shut, left + 11, top + 10);
	else figure.stamp(shut, left + 4, top + 10).stamp(shut, left + 10, top + 10);
}

const SKULL_FRONT: Grid = [
	"....oooooo....",
	"..oossssssoo..",
	".ossssssssssSo",
	".ossssssssssSo",
	"osssssssssssSo",
	"ossooossooosSo",
	"ossoxossoxosSo",
	"ossooossooosSo",
	".oSsssoosssSo.",
	"..oSsssssSSo..",
	"..osososoSSo..",
	"...oooooooo...",
];

const SKULL_SIDE: Grid = [
	"....oooooo....",
	"..oossssssoo..",
	".ossssssssssoo",
	"osssssssssssso",
	"oSssssssssssso",
	"oSssssssooosso",
	"oSssssssoxosso",
	"oSSsssssooosso",
	".oSSsssssssoo.",
	"..ooSSsssssso.",
	"....oSsososo..",
	".....ooooooo..",
];

const SKULL_BACK: Grid = [
	"....oooooo....",
	"..oossssssoo..",
	".osssssssssSo.",
	"ossssssssssSSo",
	"ossssssssssSSo",
	"ossssssssssSSo",
	"ossssssssssSSo",
	"osssssssssSSSo",
	".oSssssssSSSo.",
	"..oSSSSSSSSo..",
	"...oSSooSSo...",
	"....oo..oo....",
];

/** Draws a skull around its middle, whose eyes go out when it hurts. */
export function drawSkull(figure: Figure, [x, y]: Point, { isHurt, view }: Moment): void {
	let grid = { down: SKULL_FRONT, side: SKULL_SIDE, up: SKULL_BACK }[view];
	if (isHurt) grid = grid.map((row) => row.replaceAll("x", "o"));
	figure.stamp(grid, Math.round(x - 7), Math.round(y - 6));
}

/** Draws a sword from the hand that holds it. */
export function drawSword(
	figure: Figure,
	hand: Point,
	angle: number,
	length: number,
	tones: Tones,
	guard = "yK",
): void {
	figure.draw(rod(hand, angle, 2, length, 1.2, tones));
	figure.draw(rod(hand, angle, -1.5, 1.5, 0.8, guard));
	let turn = ((angle - 90) * Math.PI) / 180;
	let [x, y] = [hand[0] + Math.cos(turn) * 2.5, hand[1] + Math.sin(turn) * 2.5];
	figure.draw(rod([x, y], angle + 90, -2, 2, 0.8, guard));
}

/** Draws a round shield by the hand behind it. */
export function drawRoundShield(
	figure: Figure,
	[x, y]: Point,
	view: Moment["view"],
	tones: string,
): void {
	let width = view === "side" ? 3 : 4.6;
	figure.draw(ball(x, y, width, 4.8, tones));
	figure.mark(ball(x, y, width * 0.35, 1.7, "y"));
}

/** Draws an arm that lifts a bottle to the mouth, which empties as it goes. */
export function drawSip(
	figure: Figure,
	shoulder: Point,
	mouth: Point,
	{ frame, view }: Moment,
): void {
	if (view === "up") {
		let elbow: Point = [shoulder[0] + 4, shoulder[1] - 1];
		figure.draw(limb([shoulder, elbow, [elbow[0] - 2, elbow[1] - 5]], 1.6, 1.4, "vV"));
		return;
	}
	let hand: Point = frame === 0 ? [mouth[0] + 2, mouth[1] + 5] : [mouth[0] + 2.5, mouth[1] + 1.5];
	let angle = frame === 0 ? 0 : -65;
	figure.draw(
		limb([shoulder, [shoulder[0] + 1, (shoulder[1] + hand[1]) / 2 + 2], hand], 1.6, 1.4, "vV"),
	);
	figure.draw(rod(hand, angle, -1, 3.4, 2, "t"), rod(hand, angle, 3.4, 5.4, 0.9, "T"));
	if (frame === 0) figure.mark(rod(hand, angle, -1, 1.6, 1.6, "u"));
	figure.draw(ball(hand[0], hand[1] + 1, 1.7, 1.7, "sS"));
}

/** Shuts or opens a pair of eyes on a face, the left one as given and the right one mirrored. */
export function drawEyes(
	figure: Figure,
	[x, y]: Point,
	{ isHurt, isTired, view }: Moment,
	open: Grid,
	apart: number,
): void {
	if (view === "up") return;
	let eye = isHurt ? ["o.o", ".o.", "o.o"] : open;
	if (isTired)
		eye = [
			open[0]!.replaceAll(/./g, "o"),
			...open.slice(1).map((row) => row.replaceAll("x", "o")),
		].slice(0, 2);
	let [top, width] = [Math.round(y), eye[0]!.length];
	if (view === "side") {
		figure.mark(pixels(flip(eye), Math.round(x), top));
		return;
	}
	figure.mark(
		pixels(eye, Math.round(x - apart - width), top),
		pixels(flip(eye), Math.round(x + apart), top),
	);
}
