/**
 * The guardian of the church, who is no god in particular: tall wings of stone around somebody with loose
 * hair and closed eyes, who holds a small golden light at the chest for whoever wakes there.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import { carveBase, engrave, limb, robe, SIZE, toneOf } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** The line down the middle of the figure, which its wings mirror. */
const MIDDLE = 21.5;

/** A feather of a wing: where it grows and where it ends, by their distance from the middle, and how thick it is. */
type Feather = readonly [from: number, y: number, to: number, end: number, thick: number];

/** The feathers of a wing in three rows, from the long ones behind to the short ones over them. */
const FEATHERS: ReadonlyArray<ReadonlyArray<Feather>> = [
	[
		[15, 6, 19, 14, 1.5],
		[15, 7, 19.4, 20, 1.6],
		[14.5, 8, 19.2, 26, 1.6],
		[14, 9, 18.4, 31.5, 1.6],
		[13, 10, 17, 36.5, 1.6],
		[11.5, 12, 15.2, 41, 1.6],
		[10, 14, 13, 43.5, 1.5],
	],
	[
		[15, 5.5, 17.8, 11, 1.4],
		[14, 6, 17, 16.5, 1.4],
		[12.5, 7, 15.4, 21.5, 1.4],
		[11, 9, 13.6, 25.5, 1.4],
		[9.5, 11, 11.6, 28.5, 1.4],
	],
	[
		[13.5, 5, 15.4, 9.5, 1.2],
		[11.5, 6, 13.4, 13, 1.2],
		[9.8, 8, 11.4, 16.5, 1.2],
		[8.2, 10.5, 9.4, 19.5, 1.2],
	],
];

/** The front edge of a wing, from the shoulder over the head to its tip. */
const EDGE: ReadonlyArray<Feather> = [
	[5, 19, 6.5, 13.5, 1.4],
	[6.5, 13.5, 8.5, 9, 1.4],
	[8.5, 9, 11, 5.5, 1.4],
	[11, 5.5, 14, 4.2, 1.4],
	[14, 4.2, 16.4, 5.6, 1.3],
];

/** The head, with hair that falls in waves on both sides of a face at rest. */
const HEAD: Grid = [
	".....oooooo.....",
	"...oobbbaaaoo...",
	"..obccbDbbaaAo..",
	".oabccbDbbbaaAo.",
	".obccbaoDbbbaAo.",
	"oabcbDobboDbaaAo",
	"oabbDbccbbbDbaAo",
	"oaaDbcccbbbaDaAo",
	"obaobbbbbbbaoaAo",
	"oabaooobbooaoaAo",
	"oaaobbbbbbbaoAAo",
	".oabcbbbbbbaoAo.",
	"oabaobbDDbaoaAAo",
	"oaacaobbbaooAaAo",
	"oabaoooooooaaAAo",
	".oaaao....oaAAo.",
	"..oao......oAo..",
	"...o........o...",
];

/** The light, round and brighter towards its middle. */
const GLOW: Grid = ["..oooo..", ".oyzzyo.", "oyzcczyo", "oyzcczyo", ".oyzzyo.", "..oooo.."];

/** Spreads both wings behind the figure: soft lines between the feathers, and one dark edge around them all. */
function spread(sketch: Sketch): void {
	let wings = new Sketch(SIZE.height, SIZE.width);
	for (let side of [-1, 1]) {
		let shade = side < 0 ? 0.25 : -0.12;
		let lay = ([from, y, to, end, thick]: Feather, light: number, line: number) => {
			let root = MIDDLE + from * side;
			let [across, down] = [(to - from) * side, end - y];
			wings.each((column, row) => {
				let along = ((column - root) * across + (row - y) * down) / (across ** 2 + down ** 2);
				let share = Math.min(1, Math.max(0, along));
				let radius = thick * (1 - share * 0.25);
				let [aside, under] = [column - root - across * share, row - y - down * share];
				let far = Math.hypot(aside, under) - radius;
				if (far > line) return null;
				return far > 0 ? "D" : toneOf(((-aside * 0.75 - under * 0.5) / radius) * 0.55 + light);
			});
		};
		for (let [at, row] of FEATHERS.entries()) {
			for (let feather of row) lay(feather, shade + at * 0.12, 0.8);
		}
		for (let part of EDGE) lay(part, shade + 0.45, 0);
	}
	let stone = wings.grid();
	sketch.each((x, y) => {
		let key = stone[y]![x]!;
		if (key !== ".") return key;
		let beside = [stone[y]![x - 1], stone[y]![x + 1], stone[y - 1]?.[x], stone[y + 1]?.[x]];
		return beside.some((one) => one !== undefined && one !== ".") ? "o" : null;
	});
}

/** Carves the guardian. */
function carveGuardian(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	spread(sketch);
	robe(
		sketch,
		MIDDLE,
		[
			[18, 4],
			[20, 6.6],
			[24, 6.4],
			[29, 5.4],
			[36, 7.2],
			[46, 10.5],
		],
		6,
	);
	sketch
		.fill(17, 30, 9, 2, "y")
		.fill(17, 30, 4, 1, "z")
		.fill(20, 32, 3, 8, "y")
		.fill(20, 32, 1, 8, "z");
	for (let side of [-1, 1]) {
		let at = (across: number) => MIDDLE + across * side;
		limb(sketch, [at(6.6), 21.5, 2.2], [at(7.6), 27.5, 2.7]);
		limb(sketch, [at(7.2), 28, 2.6], [at(3.2), 26.6, 1.7]);
	}
	sketch
		.stamp(GLOW, 18, 22)
		.stamp(["obbo", "oaao"], 15, 26)
		.stamp(["obbo", "oaAo"], 25, 26)
		.stamp(["obbaaaAo", ".oooooo."], 18, 28)
		.stamp(HEAD, 14, 5);
	return engrave(sketch, [
		"....yy....",
		"y..yzzy..y",
		"yy.yzzy.yy",
		".yy.yy.yy.",
		"..yy..yy..",
		"...yyyy...",
	]);
}

/** The statue of the guardian. */
export const GUARDIAN = statueOf(carveGuardian());
