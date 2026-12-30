/**
 * The numbers of the sets: what each one does complete, and what a fall leaves once nothing is missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NamedPower } from "../named/powers";
import type { GodId } from "../types";

/** The gems a king or a dragon leaves in place of a piece once the character has its whole set. */
export const SET_GEMS = 2;

/** The chance of a dragon that came back to its stairs, and of Tiamat after her first fall, to leave another piece. */
export const AGAIN = { dragon: 0.25, queen: 0.75 } as const;

/** The properties of the jewel of a set, which stops no blow. */
export const JEWEL_PROPERTIES = 2;

/** How close a foe awake has to be, in pixels, for a roll to be one that gets away from it. */
export const HOUNDED = 96;

/** How far a foe has to fall from the character, in pixels, to do so without knowing who it was. */
export const UNNOTICED = 90;

/** What each set of a king does. Seconds, pixels and shares of the blow, as in the pieces with a name. */
export const KING_POWERS = {
	"goblin-king": { on: { kill: { coins: { every: 3, from: 4, each: 0.4 } } } },
	lich: { on: { kill: { mana: 3 } } },
	"rat-king": { swift: { each: 0.05, most: 6 }, frenzy: { each: 0.08, most: 5 } },
	"slime-king": {
		on: { wound: { calls: { kind: "raised", species: "slime", seconds: 14, level: 4 } } },
	},
	"wasp-queen": { edges: [{ scope: "weapons", every: 3, effects: { poison: 5 } }] },
	"toad-king": {
		effects: { roll: 1.25 },
		on: {
			landing: {
				leaves: {
					kind: "splash",
					lasts: 0.25,
					radius: 30,
					share: 0.8,
					damage: "water",
				},
			},
		},
	},
	"triton-king": {
		on: {
			charged: {
				leaves: {
					kind: "wave",
					lasts: 0.7,
					radius: 20,
					speed: 190,
					share: 0.5,
					damage: "water",
					effects: { soak: 3, push: 0.6 },
				},
			},
		},
	},
	"orc-king": {
		hurting: 0.25,
		edges: [{ scope: "weapons", when: ["hurt"], effects: { push: 0.6 } }],
	},
	"imp-king": { on: { wound: { escapes: 0.8 } } },
	"wight-king": { chills: { radius: 52, slow: 0.5 } },
	"harpy-queen": { on: { wound: { around: { radius: 110, push: 6, stun: 0.5 } } } },
	"lamia-queen": { edges: [{ scope: "weapons", when: ["finisher"], binds: 1.8 }] },
	"lizardman-king": { toughens: 1.6, isSteady: true },
	"oni-king": {
		on: {
			charged: {
				leaves: {
					kind: "crack",
					waits: 0.1,
					lasts: 0.8,
					radius: 13,
					length: 84,
					share: 0.6,
					damage: "earth",
				},
			},
		},
	},
} as const satisfies Readonly<Record<string, NamedPower>>;

/**
 * The pieces of the gods: the floor they begin to fall on, the chance of a champion and of a boss or one with a name,
 * how many times likelier the character's own god is than any other, how many times likelier a set is with each number
 * of its pieces, from none to all but one, and the pieces of others before one of theirs is sure.
 */
export const GOD_DROPS = {
	from: 10,
	chance: { champion: 0.2, great: 0.4 },
	own: 3,
	begun: [1, 20, 10, 1],
	strays: 8,
} as const;

/** What each set of a god does, whoever the character follows. */
export const GOD_POWERS = {
	tyr: {
		edges: [{ scope: "weapons", when: ["countering"], around: { radius: 2, stun: 1.5 } }],
		on: { parry: { counters: true }, block: { counters: true } },
	},
	neith: {
		on: {
			kill: { when: "unnoticed", around: { radius: Infinity, blind: 4 }, rests: 9, veils: true },
		},
	},
	kagutsuchi: {
		on: {
			kill: {
				when: "burning",
				leaves: {
					kind: "blaze",
					lasts: 0.45,
					radius: 38,
					share: 0.6,
					damage: "fire",
					effects: { burn: 3 },
				},
			},
		},
	},
	athena: { guards: 8, stands: 0.6, keeps: 6 },
	thor: {
		edges: [
			{
				scope: "weapons",
				when: ["strong"],
				rests: 0.8,
				leaves: { kind: "bolt", lasts: 0.35, radius: 32, share: 0.45, damage: "lightning" },
			},
		],
	},
	hermes: {
		on: {
			roll: { calls: { kind: "decoy", seconds: 3, level: 1 }, isBehind: true, rests: 9 },
		},
	},
	pollux: {
		on: { combo: { hits: 4, calls: { kind: "castor", seconds: 8, level: 6 }, rests: 12 } },
	},
	skadi: {
		edges: [
			{ scope: "all", every: 2, effects: { slow: 2 } },
			{ scope: "all", when: ["slowed"], insists: 2, freezes: 1.8 },
		],
	},
	illapa: { returns: 0.5 },
	hecate: { weaves: { spells: 3, power: 1.5 } },
	shu: {
		edges: [
			{ scope: "weapons", when: ["strong"], effects: { push: 1.4 } },
			{ scope: "spells", rests: 1.5, effects: { push: 1.4 } },
		],
		on: {
			slam: {
				leaves: {
					kind: "gust",
					lasts: 0.35,
					radius: 50,
					share: 0.9,
					damage: "wind",
					effects: { push: 0.5 },
				},
			},
		},
	},
	pachamama: {
		on: {
			block: {
				rests: 1.5,
				leaves: {
					kind: "stones",
					lasts: 0.6,
					radius: 40,
					share: 0.8,
					damage: "earth",
					effects: { push: 0.4 },
				},
			},
		},
	},
	amaterasu: {
		on: {
			kill: {
				when: "lit",
				around: { radius: 100, blind: 3 },
				leaves: { kind: "flash", lasts: 0.4, radius: 60 },
			},
		},
	},
	morrigan: {
		on: {
			kill: {
				when: "poisoned",
				leaves: { kind: "miasma", lasts: 0.8, radius: 54, effects: { poison: 6 } },
			},
		},
	},
	hades: { on: { kill: { raises: { every: 4, seconds: 18, level: 6 } } } },
	ogun: {
		edges: [
			{
				scope: "weapons",
				when: ["paired"],
				leaves: {
					kind: "gale",
					lasts: 0.6,
					radius: 22,
					speed: 210,
					share: 0.9,
					isAhead: true,
				},
			},
		],
	},
	cernunnos: { on: { "ally-called": { cubs: { seconds: 40, level: 3 } } } },
	odin: {
		edges: [{ scope: "all", marks: 6 }],
		ravens: { every: 1.1, share: 0.35, reach: 170 },
	},
	loki: {
		guards: 25,
		on: { guarded: { calls: { kind: "decoy", seconds: 3, level: 1 }, isBehind: true } },
	},
	hephaestus: {
		edges: [
			{
				scope: "weapons",
				when: ["enchanted"],
				rests: 0.5,
				leaves: { kind: "sparks", lasts: 0.3, radius: 32, share: 0.35, damage: "fire" },
			},
		],
	},
	poseidon: {
		edges: [
			{
				scope: "all",
				when: ["soaked"],
				rests: 4,
				leaves: {
					kind: "wave",
					lasts: 0.7,
					radius: 22,
					speed: 190,
					share: 0.7,
					damage: "water",
					effects: { soak: 3, push: 0.6 },
				},
			},
		],
	},
} as const satisfies Readonly<Record<GodId, NamedPower>>;

/**
 * What the set of Tiamat does. Each head strikes with a share of the hit that took its element, so light and fast
 * hits, slow and heavy ones, spells and allies all get about the same of it.
 */
export const QUEEN_POWER = {
	heads: { every: 5, share: 1, radius: 120, rises: 0.35, apart: 0.12, stays: 0.45 },
} as const satisfies NamedPower;

/** What each of those hits leaves on a foe, in the order they come: fire, water, ice, shadow and poison. */
export const QUEEN_TOUCH = [
	{ burn: 2 },
	{ soak: 3 },
	{ slow: 1.5 },
	{ blind: 1.2 },
	{ poison: 2.5 },
] as const;

/** What the smith asks for forging the weapon of Tiamat again into another kind, in trips to the deepest floor reached. */
export const REFORGE = { trips: 2 } as const;

/** What each set of a dragon does. */
export const DRAGON_POWERS = {
	typhon: { edges: [{ scope: "weapons", effects: { burn: 2 } }] },
	leviathan: {
		edges: [
			{ scope: "weapons", when: ["soaked"], power: 1.15 },
			{ scope: "weapons", effects: { soak: 4 } },
		],
	},
	lindorm: { edges: [{ scope: "weapons", effects: { slow: 1.5 } }] },
	nidhogg: { edges: [{ scope: "all", when: ["dark"], blind: 0.8 }] },
	ladon: {
		edges: [
			{
				scope: "weapons",
				when: ["finisher"],
				leaves: { kind: "sprouts", lasts: 1.6, radius: 28, binds: 1.2, every: 1 },
			},
		],
	},
	fafnir: {
		on: {
			charged: {
				rests: 8,
				leaves: {
					kind: "breath",
					lasts: 0.7,
					radius: 15,
					length: 78,
					share: 0.35,
					every: 0.25,
					damage: "fire",
					effects: { burn: 3 },
				},
			},
		},
	},
} as const satisfies Readonly<Record<string, NamedPower>>;
