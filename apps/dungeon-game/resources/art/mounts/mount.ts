/**
 * What the drawings of every animal to ride share: the frame they are drawn in, the moments of their
 * gaits, and the legs and the cloth they are put together from. Each comes in two layers, so whoever
 * rides goes between its back and its head.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art";

import type { Figure, Point, Tones } from "../creatures/figure";
import type { View } from "../hero";
import type { Grid, Palette } from "../sprite";

import { ball, flat, limb, pixels, shaped } from "../creatures/figure";

/** The size of the drawing without its margin, and the point between its feet. */
export const FRAME = { width: 52, height: 36, x: 26, y: 31 } as const;

/** A moment of a gait. */
export interface Moment {
	/** How far the legs reach, from gathered under the body at -1 to stretched at 1. */
	reach: number;
	/** How far the body is off the floor, in pixels. */
	rise: number;
	/** Which pair of legs is ahead: 0 and 1, or 2 and 3 for the other. */
	turn: number;
	isMoving: boolean;
	/** Whether nobody rides it yet, so its back has no cloth. */
	isWild?: boolean;
	/** Whether it is out of reach: in its ball, or in its crack. */
	isHidden?: boolean;
	/** Whether its quills are up. */
	isBristling?: boolean;
}

/** Where the moments of each gait are in the drawings of a mount. */
export const GAITS = { stand: [0], walk: [1, 2, 3, 4], run: [5, 6, 7, 8] } as const;

/** Every moment a mount is drawn at, in the order of {@link GAITS}. */
export const MOMENTS: ReadonlyArray<Moment> = [
	{ reach: 0, rise: 0, turn: 0, isMoving: false },
	{ reach: -0.45, rise: 0, turn: 0, isMoving: true },
	{ reach: 0, rise: 0.4, turn: 0, isMoving: true },
	{ reach: 0.45, rise: 0, turn: 2, isMoving: true },
	{ reach: 0, rise: 0.4, turn: 2, isMoving: true },
	{ reach: -1, rise: 0, turn: 0, isMoving: true },
	{ reach: 0.1, rise: 1, turn: 1, isMoving: true },
	{ reach: 1, rise: 2, turn: 2, isMoving: true },
	{ reach: 0.3, rise: 1, turn: 3, isMoving: true },
];

/** Which way a tail swings at each turn of a gait. */
export const SWING = [0, 1, 0, -1] as const;

/** How an animal to ride is drawn. */
export interface MountLook {
	/** How high its back is, in pixels. */
	back: number;
	/** Its colors, but for `p` and `P`, the cloth on its back, which wears those of the character. */
	palette: Palette;
	/** Its face from the front, for the status and the button. */
	face: Bitmap<any, any>;
	/** Draws it from a side at a moment, in the layer behind its rider and in the one before them. */
	draw: (view: View, moment: Moment, behind: Figure, front: Figure) => void;
}

/** A shape by its corners, moved to a place. */
export function piece([x, y]: Point, corners: ReadonlyArray<Point>, key: string) {
	return flat(
		corners.map(([across, down]): Point => [x + across, y + down]),
		key,
	);
}

/** A small mark by its upper left corner, on whole pixels. */
export function mark(grid: Grid, x: number, y: number) {
	return pixels(grid, Math.round(x), Math.round(y));
}

/** A leg from its hip to its foot, with a hoof. */
export function leg(
	figure: Figure,
	hip: Point,
	foot: Point,
	[from, to]: readonly [number, number],
	tones: Tones,
	hoof: string,
): void {
	let knee: Point = [(hip[0] + foot[0]) / 2, (hip[1] + foot[1]) / 2];
	figure.draw(
		shaped([hip, knee, foot], [from, (from + to) / 2, to], tones),
		ball(foot[0] + 0.7, foot[1] + 0.1, to + 0.6, 1.2, hoof),
	);
}

/** Where the four feet are from the side. */
export interface Feet {
	farHind: Point;
	farFore: Point;
	hind: Point;
	fore: Point;
}

/** Places the feet from the side at a moment, by where the hind and the fore legs stand. */
export function feetAt(
	{ isMoving, reach, rise }: Moment,
	hind: number,
	fore: number,
	length: number,
): Feet {
	let ground = FRAME.y - 1.2;
	let far = reach * length * 0.8;
	let near = reach * length;
	let back = isMoving && reach >= 0 ? rise * 0.7 : 0;
	let front = 0;
	if (isMoving) front = reach < 0 ? 1.5 : rise * 1.1 + reach * 1.5;
	return {
		farHind: [hind + 2.2 - far, ground - back],
		farFore: [fore + 2.5 + far, ground - front - (isMoving ? 0.6 : 0)],
		hind: [hind - 0.5 - near, ground - back * 0.6],
		fore: [fore - 0.5 + near, ground - front],
	};
}

/** The two legs seen from the front or from behind, one of them up as it moves. */
export function legPair(
	figure: Figure,
	{ isMoving, turn }: Moment,
	{
		hoof,
		spread,
		thick,
		tones,
		top,
	}: Record<"spread" | "top" | "thick", number> & {
		tones: Tones;
		hoof: string;
	},
): void {
	for (let side of [-1, 1]) {
		let isUp = isMoving && turn % 2 === 0 && side === (turn < 2 ? 1 : -1);
		let x = FRAME.x + side * spread;
		let ground = FRAME.y - 1.4 - (isUp ? 2.2 : 0);
		figure.draw(
			limb(
				[
					[x, top],
					[x, ground],
				],
				thick,
				thick * 0.8,
				tones,
			),
			ball(x, ground + 0.4, thick * 0.95 + 0.4, 1.3, hoof),
		);
	}
}

/** The cloth on its back from the side, by the middle of its upper edge. */
export function cloth(figure: Figure, [x, y]: Point, half: number, height: number): void {
	figure.draw(
		flat(
			[
				[x - half, y - 1],
				[x + half, y - 1],
				[x + half - 0.4, y + height],
				[x - half + 0.4, y + height],
			],
			"p",
		),
	);
	figure.mark(
		flat(
			[
				[x - half, y + height - 1],
				[x + half, y + height - 1],
				[x + half, y + height],
				[x - half, y + height],
			],
			"P",
		),
	);
}
