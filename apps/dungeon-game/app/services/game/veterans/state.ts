/**
 * What a playthrough remembers of its veterans. The seed makes each one again whenever it is asked for, so
 * the save only has the floors of the ones that were seen and of the ones that are gone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import * as s from "remix/data-schema";

import type { Trait } from "../foes/traits";
import type { Title } from "../rivals/titles";
import type { FoeSpecies } from "../types";

/** A common monster with a name, which lived long enough to earn it where few people arrive. */
export interface Veteran {
	/** The same for its floor in the whole playthrough. */
	id: string;
	name: string;
	title: Title;
	species: FoeSpecies;
	floor: number;
	traits: ReadonlyArray<Trait>;
}

/** The veterans of a playthrough, by their floors. */
export interface VeteranLog {
	/** The floors whose veteran was awake before the character at some time. */
	seen: number[];
	/** The floors whose veteran fell, or beat the character and became a rival. */
	gone: number[];
}

/** The veterans of a new playthrough: all of them wait, and none was seen. */
export function noVeterans(): VeteranLog {
	return { seen: [], gone: [] };
}

const FLOORS = s.array(
	s.number().refine((floor) => Number.isInteger(floor) && floor > 0, "Always a floor"),
);

/** How the veterans of a save are read; one from before them has none seen or gone. */
export const VETERANS_SCHEMA = s.defaulted(s.object({ seen: FLOORS, gone: FLOORS }), noVeterans);
