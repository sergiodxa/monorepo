/**
 * The pole of a banner in the floor, with its bar and its point, and the cloth that hangs from them. Shared by
 * the animations of the magic of war.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point, Shape } from "../../creatures/figure";

import { ball, flat, limb } from "../../creatures/figure";

/** The keys a banner is drawn with: its cloth from light to shade, its border and its sign. */
interface Cloth {
	light: string;
	dark: string;
	trim: string;
}

/**
 * A long banner that hangs from a bar by its middle, with two tails and a sign of two crossed strokes. Its
 * `sway` moves the tails to a side.
 */
export function hanging(
	[x, y]: Point,
	size: number,
	sway: number,
	{ dark, light, trim }: Cloth,
): Shape[] {
	let at = (across: number, down: number): Point => [
		x + across * size + sway * (down / 15) ** 1.5,
		y + down * size,
	];
	return [
		flat([at(-6, 0), at(6, 0), at(6, 16), at(3, 12.5), at(0, 16), at(-3, 12.5), at(-6, 16)], light),
		flat([at(2, 0), at(6, 0), at(6, 16), at(3, 12.5), at(2, 13.6)], dark),
		flat([at(-6, 0), at(6, 0), at(6, 2), at(-6, 2)], trim),
		limb([at(-2.6, 4.4), at(2.6, 9.8)], 0.7 * size, 0.7 * size, trim),
		limb([at(2.6, 4.4), at(-2.6, 9.8)], 0.7 * size, 0.7 * size, trim),
	];
}

/** The same shapes, moved. */
function moved(shapes: ReadonlyArray<Shape>, [dx, dy]: Point): Shape[] {
	return shapes.map(
		(shape): Shape =>
			(x, y) =>
				shape(x - dx, y - dy),
	);
}

/** The pole of a banner in the floor, with its bar and its point, and the cloth that hangs from them. */
export function planted(sway: number, lifted = 0): Shape[][] {
	let pole: Shape[] = [
		limb(
			[
				[0, 0],
				[0, -44],
			],
			1.1,
			1.1,
			"bB",
		),
		limb(
			[
				[-8, -39],
				[8, -39],
			],
			1,
			1,
			"yY",
		),
		ball(-8.4, -39, 1.5, 1.5, "yY"),
		ball(8.4, -39, 1.5, 1.5, "yY"),
		flat(
			[
				[-2.4, -44],
				[0, -51],
				[0, -44],
			],
			"s",
		),
		flat(
			[
				[0, -44],
				[0, -51],
				[2.4, -44],
			],
			"m",
		),
	];
	let cloth = hanging([0, -38.5], 1.32, sway, { light: "r", dark: "R", trim: "y" });
	return [moved(pole, [0, -lifted]), moved(cloth, [0, -lifted])];
}
