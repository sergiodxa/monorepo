/**
 * What a stratum of the dungeon brings to its rooms: a tilesheet with the names every room asks for,
 * its colors, and its own light.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ring } from "../room";
import type { Palette } from "../sprite";
import type { TileSet } from "../tiles";

/** The strata by name, in no order: the seed decides which one comes first. */
export const STRATUM_IDS = ["caves", "forest", "ruins", "forge", "frozen"] as const;

/** A stratum. */
export type StratumId = (typeof STRATUM_IDS)[number];

/** The stratum with a name that comes from outside, or null when the dungeon has none called that. */
export function stratumNamed(name: unknown): StratumId | null {
	return STRATUM_IDS.find((id) => id === name) ?? null;
}

/** A light that something of a stratum gives. */
export interface Glow {
	/** What it opens in the dark, by the units from its middle. */
	reach: ReadonlyArray<Ring>;
	/** The color it leaves over what it lights, and how strong. */
	tint: string;
	rings: ReadonlyArray<Ring>;
	/** How fast it breathes, in turns a second. */
	pace: number;
}

/** The light of a stratum. */
export interface StratumLight {
	/** The color of its dark, and how much of the room it hides. */
	night: { color: string; strength: number };
	/** What grows in its walls, at the places a room calls veins. */
	vein: Glow;
	/** What lies on its floor and shines, when something does. */
	floor: Glow | null;
}

/** A stratum, ready to paint. */
export interface Stratum {
	tiles: TileSet;
	palette: Palette;
	light: StratumLight;
}
