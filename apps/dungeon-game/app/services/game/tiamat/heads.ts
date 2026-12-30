/**
 * How each head of Tiamat strikes: a cone of fire, a jet that sweeps the floor, a wind that freezes it, a bite out of a
 * cloud of shadow and a fan of spores. Each attack grows with what is out of her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";
import type { Phase, Species } from "../foes/species";
import type { Nature } from "../weaknesses";
import type { StratumId } from "../world/types";

import type { HeadSpecies } from "./kinds";

import { BAR } from "./balance";

/** Anywhere in her lair, with a column in between or not. */
const ANYWHERE = { range: { from: 0, to: 900 }, blind: true } as const;

/** How long a head stays low after it strikes, by how much of her is out, in seconds. */
const LOW = [2.1, 1.9, 1.8] as const;

/** The fire of the red head, which opens as it goes and leaves the floor burning. */
const FIRE = {
	id: "tiamat-fire",
	kind: "slam",
	mark: "fire",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 1.1,
	rest: LOW[0],
	cost: 20,
	radius: 13,
	widens: 4,
	count: 7,
	gap: 0.07,
	apart: 25,
	lasts: 1.3,
	effects: { burn: 0.6 },
} as const satisfies Move;

/** The jet of the blue head, which turns over the floor and leaves puddles. */
const JET = {
	id: "tiamat-jet",
	kind: "slam",
	mark: "wave",
	at: "self",
	shape: "swath",
	...ANYWHERE,
	windup: 1.1,
	rest: LOW[0],
	cost: 20,
	radius: 15,
	count: 7,
	lines: 5,
	turns: 0.24,
	gap: 0.2,
	apart: 27,
	effects: { soak: 3, push: 1 },
	leaves: { kind: "puddle", lasts: 7 },
} as const satisfies Move;

/** The wind of the white head, which slows whoever it reaches and freezes the floor. */
const WIND = {
	id: "tiamat-wind",
	kind: "slam",
	mark: "ice",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 1.05,
	rest: LOW[0],
	cost: 20,
	radius: 16,
	widens: 5,
	count: 6,
	gap: 0.1,
	apart: 27,
	power: 0.85,
	effects: { slow: 1.6 },
	leaves: { kind: "frost", lasts: 7 },
} as const satisfies Move;

/** The cloud the black head breathes over the character, which its bite comes out of. */
const CLOUD = {
	id: "tiamat-cloud",
	kind: "slam",
	mark: "shade",
	at: "hero",
	...ANYWHERE,
	windup: 0.95,
	rest: 0.2,
	cost: 12,
	radius: 34,
	power: 0.5,
	leaves: { kind: "shade", lasts: 6 },
	next: "tiamat-bite",
} as const satisfies Move;

/** The bite out of the cloud, wherever the character has gone. */
const BITE = {
	id: "tiamat-bite",
	kind: "slam",
	mark: "bite",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.8,
	rest: LOW[0],
	cost: 12,
	radius: 25,
	follow: true,
} as const satisfies Move;

/** The spores of the green head, open like a fan. */
const SPORES = {
	id: "tiamat-spores",
	kind: "shoot",
	shot: "venom",
	...ANYWHERE,
	windup: 0.95,
	rest: 0.2,
	cost: 12,
	speed: 130,
	count: 7,
	spread: 0.27,
	power: 0.75,
	effects: { poison: 2 },
	next: "tiamat-garden",
} as const satisfies Move;

/** The plants that come up where the spores fell and hold the feet. */
const GARDEN = {
	id: "tiamat-garden",
	kind: "slam",
	mark: "venom",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.75,
	rest: LOW[0],
	cost: 12,
	radius: 20,
	count: 3,
	gap: 0.34,
	power: 0.7,
	effects: { poison: 1.5 },
	leaves: { kind: "sprouts", lasts: 7 },
	follow: true,
} as const satisfies Move;

/** What a head does in each of her bars: the attack it opens with, and the one that follows it when it has two. */
type Bars = readonly [ReadonlyArray<Move>, ReadonlyArray<Move>, ReadonlyArray<Move>];

/** The attacks of each head, one list for each bar. */
const ATTACKS: Readonly<Record<HeadSpecies, Bars>> = {
	"tiamat-red": [
		[FIRE],
		[{ ...FIRE, rest: LOW[1], count: 8 }],
		[{ ...FIRE, windup: 1, rest: LOW[2], count: 9, widens: 4.4 }],
	],
	"tiamat-blue": [
		[JET],
		[{ ...JET, rest: LOW[1], count: 8 }],
		[{ ...JET, windup: 1, rest: LOW[2], count: 8, lines: 6 }],
	],
	"tiamat-white": [
		[WIND],
		[{ ...WIND, rest: LOW[1], count: 7 }],
		[{ ...WIND, windup: 0.95, rest: LOW[2], count: 7, widens: 5.6 }],
	],
	"tiamat-black": [
		[CLOUD, BITE],
		[CLOUD, { ...BITE, rest: LOW[1], count: 2, gap: 0.55 }],
		[
			{ ...CLOUD, windup: 0.85 },
			{ ...BITE, rest: LOW[2], count: 3, gap: 0.5 },
		],
	],
	"tiamat-green": [
		[SPORES, GARDEN],
		[SPORES, { ...GARDEN, rest: LOW[1] }],
		[
			{ ...SPORES, windup: 0.85, count: 9 },
			{ ...GARDEN, rest: LOW[2], count: 4 },
		],
	],
};

/** A head, which stays where her neck takes it and strikes when its turn comes. */
function headed(species: HeadSpecies, stratum: StratumId, power: number): Species {
	let phases = ATTACKS[species].map((moves): Phase => ({ manner: "still", speed: 0, moves }));
	return {
		stratum,
		role: "boss",
		sight: 900,
		patience: { base: 0, each: 0 },
		commits: true,
		grace: 17,
		power,
		protection: BAR.protection,
		life: BAR.life,
		manner: "still",
		speed: 0,
		moves: phases[0]!.moves,
		phases,
	};
}

/** The numbers and the attacks of each head. */
export const HEAD_FIGHTS: Readonly<Record<HeadSpecies, Species>> = {
	"tiamat-red": headed("tiamat-red", "forge", 2),
	"tiamat-blue": headed("tiamat-blue", "ruins", 2.1),
	"tiamat-white": headed("tiamat-white", "frozen", 1.9),
	"tiamat-black": headed("tiamat-black", "frozen", 2.3),
	"tiamat-green": headed("tiamat-green", "forest", 2),
};

/** What each head is weak to, as the dragon of its color is, and what it resists, its own element first. */
export const HEAD_NATURES: Readonly<Record<HeadSpecies, Nature>> = {
	"tiamat-red": { weak: "water", resists: ["fire", "wind"] },
	"tiamat-blue": { weak: "lightning", resists: ["water", "ice"] },
	"tiamat-white": { weak: "fire", resists: ["ice", "wind"] },
	"tiamat-black": { weak: "light", resists: ["darkness", "earth"] },
	"tiamat-green": { weak: "slash", resists: ["earth", "darkness"] },
};
