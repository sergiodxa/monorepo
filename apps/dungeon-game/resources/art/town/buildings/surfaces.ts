/**
 * What the walls of the buildings are made of, and the beams that hold them, for every piece that joins them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sketch, band, grain } from "../../sketch";
import { ashlarAt } from "../ground/surfaces";

/** What the front of a building is made of. */
export type WallKind = "timber" | "stone" | "white";

export const WALL_KINDS: ReadonlyArray<WallKind> = ["timber", "stone", "white"];

/** Lighter stone for the church, from the keys of the plain one. */
const WHITEN: Readonly<Record<string, string>> = { U: "R", V: "A", W: "B", X: "C", Y: "D" };

/** A wall's surface at a pixel, without its frame. */
export function surfaceAt(kind: WallKind, x: number, y: number): string {
	if (kind === "stone") return ashlarAt(x, y);
	if (kind === "white") return WHITEN[ashlarAt(x, y)]!;
	return band(
		grain(x >> 1, y, 71),
		[
			[0.05, "A"],
			[0.1, "C"],
		],
		"B",
	);
}

/** A beam, lit on its upper left side. */
export function drawBeam(
	sketch: Sketch,
	x: number,
	y: number,
	width: number,
	height: number,
): Sketch {
	sketch.fill(x, y, width, height, "F");
	if (width > height)
		return sketch.fill(x, y, width, 1, "E").fill(x, y + height - 1, width, 1, "H");
	return sketch.fill(x, y, 1, height, "E").fill(x + width - 1, y, 1, height, "H");
}
