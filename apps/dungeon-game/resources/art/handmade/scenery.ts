/**
 * What the large things of a room made by hand are laid from: each one a drawing of a few tiles with its place in the
 * room, flat on the floor or standing on it, and the lights some of them give.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { TownLight } from "../town/lights";

/** A drawing with the box of tiles it takes in its room, whose last row is where it stands. */
export interface Prop {
	/** What it is called among the ones of its room. */
	name: string;
	column: number;
	row: number;
	columns: number;
	rows: number;
	/** Draws it whole, which takes a while, so only the sheets of the styles that can have it ask. */
	draw: () => Bitmap;
}

/** Everything a room made by hand has over its walls and its floor. */
export interface Scenery {
	/** What lies on the floor, which everybody walks over. */
	flat: ReadonlyArray<Prop>;
	/** What stands, which covers whoever is behind it. */
	stands: ReadonlyArray<Prop>;
	/** What gives light on its own. */
	lamps: ReadonlyArray<TownLight>;
}
