/**
 * What every slime is: it squashes flat and hops onto whoever is in front, any blow but one of its own kind of damage
 * splits it in two, and each half grows back when nobody touches it for a while. A variant changes only what it says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DamageType } from "../../damage";
import type { Blast } from "../../foes/blasts";
import type { MarkKind } from "../../foes/mind";
import type { Species } from "../../foes/species";
import type { FoeSpecies } from "../../types";
import type { Nature } from "../../weaknesses";
import type { HitEffects } from "../../weapons/effects";
import type { LeavingKind } from "../../world/leavings";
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

/** What spreads around a slime where it lands. */
export interface Quake {
	radius: number;
	power: number;
	kind?: MarkKind;
	damage?: DamageType;
	effects?: HitEffects;
}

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
	/** The pollen around it after each hop: how far, the seconds it takes to open and lasts, and how long it slows for. */
	pollen?: { radius: number; opens: number; lasts: number; slows: number };
	/** The life each blow it lands gives it, which also makes a half whole at once. */
	drinks?: number;
	/** What spreads around it where it lands from a hop: how far, the share of its power, and what it is and does if not a quake. */
	quakes?: Quake;
	/** What it leaves on the floor where it lands from a hop. */
	leaves?: { kind: LeavingKind; radius: number; lasts: number };
	/** The spores that burst where it splits: how far, the share of its power and the seconds of poison. */
	spores?: { radius: number; power: number; poison: number };
	/** How many times faster a half grows back in water. */
	soaks?: number;
	/** The seconds it sticks to whoever it reaches, unless they roll or hit it, and the ones it rests for after that. */
	clings?: { holds: number; rests: number };
	/** The seconds it stays soft after coming up from below; later it is hard, and no cut or thrust gets through. */
	cools?: { after: number };
	/** Whether metal covers its front, which only a blunt blow or magic goes through; it is open while it rests. */
	plated?: boolean;
	/** What each other one of its own in the room adds to its speed, and the most that it all comes to. */
	packs?: { each: number; most: number };
	/** The powers it goes through, one after another, and the seconds it stays with each. */
	turns?: { each: number; coats: ReadonlyArray<Pick<SlimePowers, "leaves" | "quakes">> };
	/** How a half goes off when nobody touches it: after how many seconds, how long it swells for first, and its blast. */
	bursts?: Blast & { after: number; swells: number };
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
	{
		species = {},
		...rest
	}: { species?: Partial<Species>; nature: Nature; roams?: "anywhere" | "abyss" },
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
