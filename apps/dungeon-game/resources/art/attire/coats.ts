/**
 * How what goes on the body is drawn: the front of a coat, a robe or a breastplate, its side and what hangs behind it,
 * from which every view of the character wearing it is made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Layer } from "../hero";
import type { Grid, Palette } from "../sprite";

import type { BodyAttire, Tones } from "./attire";
import type { Half } from "./crowns";

import { rimmed } from "./attire";
import { wholeOf } from "./crowns";

/** The first row of the tall frame a breastplate covers, which leaves its shoulders room to rise beside the chin. */
const SHOULDERS = 20;

/** What a breastplate is drawn from: rows from the shoulders to the thighs, as wide as the tall frame. */
export interface CoatShape {
	/** The tones of the sleeves. */
	tones: Tones;
	colors: Palette;
	front: Grid | Half;
	/** From the side, facing right. */
	side: Grid;
	/** What the front has and the back does not, each key with the one that takes its place. */
	gems?: Readonly<Record<string, string>>;
	/** From behind, when it is more than the front without its gems. */
	back?: Grid | Half;
	/** What hangs or opens behind the body, from the same first row. */
	behind?: Readonly<{ down?: Grid | Half; side?: Grid; up?: Grid | Half }>;
}

/** A layer of a breastplate with its outline, open at the thighs so the legs come out of it. */
function coatLayer(shape: Grid | Half): Layer {
	let grid = wholeOf(shape);
	let [from, rows] = rimmed(SHOULDERS, grid);
	return [from, rows.slice(0, SHOULDERS + grid.length)];
}

/** A drawing with some of its keys changed for others. */
function without(grid: Grid, gems: Readonly<Record<string, string>>): Grid {
	return grid.map((row) => row.replace(/./g, (key) => gems[key] ?? key));
}

/** What a breastplate looks like on the body from every side. */
export function coatOf({
	behind,
	colors,
	front,
	gems = {},
	side,
	tones,
	back = without(wholeOf(front), gems),
}: CoatShape): BodyAttire {
	let views = Object.entries(behind ?? {}).map(
		([view, shape]) => [view, coatLayer(shape)] as const,
	);
	return {
		tones,
		colors,
		front: { down: coatLayer(front), side: coatLayer(side), up: coatLayer(back) },
		behind: Object.fromEntries(views),
	};
}
