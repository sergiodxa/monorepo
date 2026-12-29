/**
 * The numbers of the sets: what each one does complete, and what a fall leaves once nothing is missing.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { NamedPower } from "../named/powers";

/** The gems a king or a dragon leaves in place of a piece once the character has its whole set. */
export const SET_GEMS = 2;

/** The properties of the jewel of a set, which stops no blow. */
export const JEWEL_PROPERTIES = 2;

/** What each set of a king does. Seconds, pixels and shares of the blow, as in the pieces with a name. */
export const KING_POWERS = {
	"goblin-king": { on: { kill: { coins: { every: 3, from: 4, each: 0.4 } } } },
	lich: { on: { kill: { mana: 3 } } },
	"rat-king": { swift: { each: 0.05, most: 6 } },
	"slime-king": {
		on: { wound: { calls: { kind: "raised", species: "slime", seconds: 14, level: 4 } } },
	},
	"wasp-queen": { edges: [{ scope: "weapons", every: 5, effects: { poison: 5 } }] },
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
	"orc-king": { hurting: 0.18 },
	"imp-king": { on: { wound: { escapes: 0.8 } } },
	"wight-king": { chills: { radius: 52, slow: 0.5 } },
	"harpy-queen": { on: { wound: { around: { radius: 110, push: 6, stun: 0.5 } } } },
	"lamia-queen": { edges: [{ scope: "weapons", when: ["finisher"], binds: 1.8 }] },
	"lizardman-king": { toughens: 1.3 },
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
