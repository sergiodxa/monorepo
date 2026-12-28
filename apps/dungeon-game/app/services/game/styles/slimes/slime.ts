/**
 * What every slime is: it squashes flat and hops onto whoever is in front, any blow but one of its own kind of damage
 * splits it in two, and each half grows back when nobody touches it for a while. A variant changes only what it says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Species } from "../../foes/species";
import type { FoeSpecies } from "../../types";
import type { Nature } from "../../weaknesses";
import type { Monster } from "../monster";

import { defineMonster } from "../monster";

/** How a half of a slime grows back: the seconds nobody has to touch it for. */
export const REGROWTH = { after: 10 } as const;

/** The hop of a slime, its only attack in most variants. */
export const HOP = {
	id: "hop",
	kind: "run",
	windup: 0.5,
	rest: 0.95,
	cost: 34,
	range: { from: 0, to: 60 },
	time: 0.36,
	speed: 180,
} as const;

/** What a slime does besides hopping and splitting. Several can go together. */
export interface SlimePowers {
	/** The power, on the first floor, of the shock it gives back to a weapon of metal, unless it is resting. */
	shocks?: number;
	/** How many blows the crystals inside it stop, which a blunt one breaks all at once. */
	stops?: number;
	/** The crystals it leaves besides its own. */
	sheds?: number;
	/** Who comes out of it when it falls whole. */
	raises?: FoeSpecies;
	/** How far it splashes when it runs into a wall, and the share of its power that lands. */
	splashes?: { radius: number; power: number };
	/** The seconds it flees for before it sinks into the floor. */
	flees?: number;
}

/** A slime: what every list of the game reads of it, and its powers. */
export interface Slime {
	monster: Monster;
	powers: SlimePowers;
}

/** Declares a slime by what it has different from the common one. */
export function defineSlime(
	{ species = {}, ...rest }: { species?: Partial<Species>; nature: Nature; roams?: "anywhere" },
	powers: SlimePowers = {},
): Slime {
	return {
		monster: defineMonster({
			species: {
				role: "swarm",
				grace: 4,
				stratum: "caves",
				manner: "approach",
				speed: 40,
				sight: 108,
				power: 1.1,
				protection: 0,
				life: 0.5,
				patience: { base: 0.5, each: 0.4 },
				falls: { kind: "split", into: 2, unless: rest.nature.weak, crowd: 8 },
				moves: [HOP],
				...species,
			},
			spoils: { part: "ear" },
			named: "beasts",
			avoids: ["shadow", "embers", "burst"],
			...rest,
		}),
		powers,
	};
}
