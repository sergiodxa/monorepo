/**
 * How Jokul fights: slow and heavy, with a pillar of ice for a club. What it strikes freezes, and the frost it leaves
 * slows whoever crosses it, so the way to beat it is to lead it where the floor is still free.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** The pillar of ice from side to side. */
const CLUB = {
	id: "jokul-club",
	kind: "sweep",
	windup: 0.8,
	rest: 1.3,
	cost: 28,
	range: { from: 0, to: 56 },
	reach: 58,
	arc: 1.2,
	time: 0.28,
	step: 50,
	effects: { push: 0.8, slow: 1 },
} as const;

/** The pillar on the floor, from which a ridge of ice goes out. */
const RIDGE = {
	id: "jokul-ridge",
	kind: "slam",
	mark: "ice",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 0.95,
	rest: 1.3,
	cost: 30,
	radius: 15,
	widens: 0.8,
	count: 8,
	gap: 0.09,
	apart: 26,
	lasts: 0.7,
	effects: { slow: 1.4 },
	leaves: { kind: "frost", lasts: 6 },
	cooldown: 4,
} as const;

/** Splinters of its beard, thrown apart. */
const SPLINTERS = {
	id: "jokul-splinters",
	kind: "shoot",
	shot: "ice",
	windup: 0.75,
	rest: 1.1,
	cost: 24,
	range: { from: 56, to: 260 },
	speed: 140,
	count: 3,
	spread: 0.3,
	power: 0.8,
	effects: { slow: 1 },
	cooldown: 2,
} as const;

/** The ice that falls after the character. */
const HAIL = {
	id: "jokul-hail",
	kind: "slam",
	mark: "ice",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.85,
	rest: 1.4,
	cost: 30,
	radius: 17,
	count: 4,
	gap: 0.45,
	power: 0.8,
	effects: { slow: 1.2 },
	cooldown: 7,
} as const;

/** The winter that comes out of it all at once. */
const WINTER = {
	id: "jokul-winter",
	kind: "slam",
	mark: "ice",
	at: "self",
	windup: 1.2,
	rest: 1.8,
	cost: 36,
	range: { from: 0, to: 100 },
	blind: true,
	radius: 76,
	lasts: 0.4,
	effects: { slow: 2 },
	leaves: { kind: "frost", lasts: 5 },
	cooldown: 9,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = { ...SUMMONS, id: "jokul-call", brings: ["wild-ice", "wild-ice"], most: 2 } as const;

/** The lord of ice. */
export const JOKUL: Lord = {
	species: lordly(
		{ stratum: "frozen", grace: 15, power: 1.8, protection: 2, life: 14, commits: true },
		[
			{ manner: "approach", speed: 32, moves: [CLUB, RIDGE, SPLINTERS] },
			{
				manner: "approach",
				speed: 34,
				opens: "jokul-call",
				moves: [CALL, HAIL, CLUB, RIDGE, SPLINTERS],
			},
			{
				manner: "approach",
				speed: 40,
				opens: "jokul-winter",
				moves: [CALL, WINTER, HAIL, { ...CLUB, windup: 0.7 }, RIDGE, { ...SPLINTERS, count: 5 }],
			},
		],
	),
	nature: { weak: "fire", resists: ["water", "wind"], immune: "ice" },
	servant: "wild-ice",
	teaches: "ice-elemental",
};
