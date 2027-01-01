/**
 * The spells of lightning: a spark that flies, the line that jumps from one foe to the next, and the
 * clouds of the storm with their bolts and the charge they leave, and the being that comes down with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../creatures/figure";

import { snap } from "../sprite";

import { LIGHTNING, jagged } from "./effect";
import { clouds } from "./lightning/clouds";
import { crackle } from "./lightning/crackle";
import { descends } from "./lightning/descends";
import { flight } from "./lightning/flight";
import { ground } from "./lightning/ground";
import { sign } from "./lightning/sign";
import { strike } from "./lightning/strike";

/** A piece of a lightning line: a rectangle in units, with its color. */
export interface Stroke {
	x: number;
	y: number;
	width: number;
	height: number;
	color: string;
}

/** The widths of a lightning line from its light to its heart, in units. */
const STROKES = [
	{ size: 4, color: LIGHTNING.V! },
	{ size: 2.5, color: LIGHTNING.y! },
	{ size: 1, color: LIGHTNING.w! },
];

/**
 * The line of lightning between two places, whatever their distance, as rectangles on whole pixels to
 * fill in order. Another step gives another shape: change it about 20 times a second.
 */
export function lightningBetween(from: Point, to: Point, step: number): Stroke[] {
	let bends = Math.max(3, Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 9));
	let joints = jagged(from, to, bends, 5, step);
	let places = joints.slice(1).flatMap((end, index) => {
		let start = joints[index]!;
		let count = Math.max(1, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1])));
		return Array.from({ length: count + 1 }, (_, at): Point => [
			start[0] + ((end[0] - start[0]) * at) / count,
			start[1] + ((end[1] - start[1]) * at) / count,
		]);
	});
	return STROKES.flatMap(({ color, size }) =>
		places.map(([x, y]) => ({
			x: snap(x - size / 2),
			y: snap(y - size / 2),
			width: size,
			height: size,
			color,
		})),
	);
}

/** The spark: it flies, and it crackles on what it hits. */
const SPARK = { flight, impact: crackle(10, 4, 22) };

/** What the line of a chain leaves on each foe it reaches. The line itself is `lightningBetween`. */
const CHAIN_LIGHTNING = { impact: crackle(15, 5, 20) };

/** The storm: its clouds, the place a bolt will land on, the bolt, its burst and the charge it leaves. */
const STORM = { clouds, sign, flight: strike, impact: crackle(14, 4, 20), area: ground };

/** The being of thunder: bolts bring it, it crackles where it leaps from, and it goes out in sparks. */
const THUNDER_ELEMENTAL = {
	rise: descends,
	impact: crackle(12, 4, 22),
	slam: crackle(28, 5, 20),
	falls: crackle(18, 6, 16),
};

/** What every spell of lightning shows. */
export const LIGHTNING_ANIMATIONS = {
	spark: SPARK,
	"chain-lightning": CHAIN_LIGHTNING,
	storm: STORM,
	"thunder-elemental": THUNDER_ELEMENTAL,
} as const;
