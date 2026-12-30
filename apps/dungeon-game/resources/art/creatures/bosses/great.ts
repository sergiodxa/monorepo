/**
 * What the dragons with a name share in their drawings: places told from the feet, long bodies along a line, and what
 * stands on their backs. Each of them has a body of its own, so nothing here says how a dragon looks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../creature";
import type { Point, Shape } from "../figure";

import { choose, curve, flat, limb, shaped } from "../figure";
import { LargeFigure } from "../large-figure";

/** A place told from a part of a body: along it, and out of it. */
export type Place = (along: number, out: number) => Point;

/** The picture of a great creature in measures, the place of its feet in it, and the pixels a measure takes. */
export interface Canvas {
	width: number;
	height: number;
	feet: Point;
	scale: number;
}

/** The size and the feet of a drawing in pixels, and an empty figure of that size. */
export function canvasOf({ feet, height, scale, width }: Canvas): {
	size: { width: number; height: number; feet: Point };
	figure: () => LargeFigure;
} {
	let size = { width: Math.ceil(width * scale), height: Math.ceil(height * scale) };
	return {
		size: { ...size, feet: [Math.round(feet[0] * scale), Math.round(feet[1] * scale)] },
		figure: () => new LargeFigure({ ...size, scale }),
	};
}

/** How far a moment has gathered and how far it has struck, from 0 to 1; a hurt one does neither. */
export function effortOf({ isHurt, thrust }: Moment): { drawn: number; struck: number } {
	return { drawn: isHurt ? 0 : Math.max(0, -thrust), struck: Math.max(0, thrust) };
}

/** How far a hit throws the head aside and up, which shows from behind too. */
const THROWN = [5, -3] as const;

/** A place that goes from its rest toward the one of a gathered body or of one that strikes, thrown off by a hit. */
export function poised(rest: Point, back: Point, far: Point, moment: Moment): Point {
	let { drawn, struck } = effortOf(moment);
	let mix = (axis: 0 | 1): number =>
		rest[axis] +
		(back[axis] - rest[axis]) * drawn +
		(far[axis] - rest[axis]) * struck +
		(moment.pose === "stagger" ? THROWN[axis] : 0);
	return [mix(0), mix(1)];
}

/** A smooth line through some places with only as many joints as it needs. */
export function lineOf(places: ReadonlyArray<Point>): Point[] {
	return places.length < 4 ? curve(places) : curve(places).filter((_, index) => index % 2 === 0);
}

/** A long body along a line, as thick at each share of it as asked, in pieces that are quick to paint. */
export function lengthOf(
	line: ReadonlyArray<Point>,
	thick: (share: number) => number,
	tones: string,
): Shape[] {
	let last = line.length - 1;
	return line
		.slice(1)
		.map((end, index) =>
			shaped([line[index]!, end], [thick(index / last), thick((index + 1) / last)], tones),
		);
}

/** The place told from each joint inside a line, whose out is to the left of the way it goes when `way` is 1. */
export function alongOf(
	line: ReadonlyArray<Point>,
	way: number,
	each: (on: Place, share: number, long: number) => Shape[],
): Shape[] {
	return line.slice(1, -1).flatMap(([x, y], index) => {
		let [before, next] = [line[index]!, line[index + 2]!];
		let [dx, dy] = [next[0] - before[0], next[1] - before[1]];
		let long = Math.hypot(dx, dy) || 1;
		let on: Place = (along, out) => [
			x + (dx * along + dy * out * way) / long,
			y + (dy * along - dx * out * way) / long,
		];
		return each(on, (index + 1) / (line.length - 1), long);
	});
}

/** The place told from the end of a line, ahead of it and to its side. */
export function endOf(line: ReadonlyArray<Point>): Place {
	let [before, end] = [line.at(-2)!, line.at(-1)!];
	let [dx, dy] = [end[0] - before[0], end[1] - before[1]];
	let long = Math.hypot(dx, dy) || 1;
	return (along, out) => [
		end[0] + (dx * along - dy * out) / long,
		end[1] + (dy * along + dx * out) / long,
	];
}

/** The pale plates of a belly or a throat along a line beside the middle of a body, `aside` toward its front. */
export function platesOf(
	line: ReadonlyArray<Point>,
	{ aside, thick, way }: { aside: number; thick: (share: number) => number; way: number },
	[pale, seam]: readonly [string, string],
): Shape[] {
	let front = alongPlaces(line, -aside, way);
	return [
		...lengthOf(front, thick, pale),
		...alongOf(front, way, (on, share) => [
			limb([on(0, -thick(share) * 0.9), on(0, thick(share) * 0.9)], 0.7, 0.7, seam),
		]),
	];
}

/** A line beside another one, `out` away from it. */
function alongPlaces(line: ReadonlyArray<Point>, out: number, way: number): Point[] {
	return line.map(([x, y], index) => {
		let [before, next] = [
			line[Math.max(0, index - 1)]!,
			line[Math.min(line.length - 1, index + 1)]!,
		];
		let [dx, dy] = [next[0] - before[0], next[1] - before[1]];
		let long = Math.hypot(dx, dy) || 1;
		return [x + (dy * out * way) / long, y - (dx * out * way) / long];
	});
}

/** A place told from a head, turned by degrees: ahead of it, and down. */
export function turned([x, y]: Point, degrees: number, way = 1): Place {
	let angle = (degrees * Math.PI) / 180;
	let [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	return (ahead, down) => [x + (ahead * cos - down * sin) * way, y + ahead * sin + down * cos];
}

/** How far the nose points down, in degrees, and how far the jaws are apart in a moment. */
export function jawsOf({ isHurt, isTired, thrust }: Moment): { pitch: number; gape: number } {
	return choose(
		{ pitch: 6, gape: 0 },
		[isHurt, { pitch: -18, gape: 3 }],
		[isTired, { pitch: 22, gape: 4 }],
		[thrust < 0, { pitch: -14, gape: 3 }],
		[thrust > 0, { pitch: 4, gape: 8 + thrust * 5 }],
	);
}

/** An eye under a heavy brow, or a line when it is shut. */
export function eyeOf(
	on: Place,
	{ isHurt, isTired }: Pick<Moment, "isHurt" | "isTired">,
	size = 1,
): Shape[] {
	let at = (along: number, down: number): Point => on(along * size, down * size);
	if (isHurt || isTired) return [limb([at(-4, 0), at(4, 0.8)], 0.8, 0.8, "o")];
	return [
		flat([at(-5, -4), at(5, -0.8), at(3.4, 3), at(-2.6, 2.4)], "o"),
		flat([at(-3.4, -1.8), at(3.4, 0.2), at(2.4, 2), at(-2, 1.4)], "x"),
		limb([at(1, -0.6), at(1, 1.2)], 0.8, 0.8, "o"),
	];
}
