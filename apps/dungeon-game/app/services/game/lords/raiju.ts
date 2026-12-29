/**
 * How Raiju fights: as the bolt it came with. It turns around the character, leaps in a straight line and lets the
 * thunder fall behind it, and a leap that ends in a wall or a pillar leaves it stunned and open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** A bite, from up close. */
const BITE = {
	id: "raiju-bite",
	kind: "run",
	windup: 0.5,
	rest: 0.9,
	cost: 24,
	range: { from: 0, to: 80 },
	time: 0.3,
	speed: 280,
	touch: 16,
} as const;

/** The leap that crosses the room, with sparks behind it. */
const LEAP = {
	id: "raiju-leap",
	kind: "run",
	windup: 0.75,
	rest: 1,
	cost: 30,
	range: { from: 50, to: 400 },
	time: 0.75,
	speed: 370,
	touch: 18,
	stun: 1.7,
	trail: { kind: "shock", lasts: 0.8, radius: 11 },
	cooldown: 3,
} as const;

/** The bolts that fall after the character. */
const BOLTS = {
	id: "raiju-bolts",
	kind: "slam",
	mark: "shock",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.8,
	rest: 1.2,
	cost: 28,
	radius: 17,
	count: 3,
	gap: 0.45,
	power: 0.8,
	cooldown: 5,
} as const;

/** The charge of its mane, all around it. */
const MANE = {
	id: "raiju-mane",
	kind: "slam",
	mark: "shock",
	at: "self",
	shape: "ring",
	windup: 0.85,
	rest: 1.4,
	cost: 30,
	range: { from: 0, to: 80 },
	radius: 18,
	count: 10,
	apart: 46,
	cooldown: 4,
} as const;

/** Three sparks from its tails. */
const SPARKS = {
	id: "raiju-sparks",
	kind: "shoot",
	shot: "bolt",
	windup: 0.65,
	rest: 1,
	cost: 24,
	range: { from: 60, to: 280 },
	speed: 175,
	count: 3,
	spread: 0.5,
	power: 0.8,
	cooldown: 3,
} as const;

/** The second leap, right after the first. */
const BOUND = {
	...LEAP,
	id: "raiju-bound",
	windup: 0.6,
	range: { from: 0, to: 400 },
	follow: true,
	cooldown: 0,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = {
	...SUMMONS,
	id: "raiju-call",
	brings: ["wild-thunder", "wild-thunder"],
	most: 2,
} as const;

/** The beast of the thunder. */
export const RAIJU: Lord = {
	species: lordly({ stratum: "frozen", grace: 14, power: 1.6, protection: 1.4, life: 13 }, [
		{ manner: "circle", speed: 80, moves: [BITE, LEAP, SPARKS] },
		{ manner: "circle", speed: 84, opens: "raiju-call", moves: [CALL, BOLTS, BITE, LEAP, MANE] },
		{
			manner: "circle",
			speed: 92,
			opens: "raiju-mane",
			moves: [CALL, MANE, BOLTS, { ...LEAP, rest: 0.3, next: "raiju-bound" }, BOUND, BITE, SPARKS],
		},
	]),
	nature: { weak: "earth", resists: ["water", "light"], immune: "lightning" },
	servant: "wild-thunder",
	teaches: "thunder-elemental",
};
