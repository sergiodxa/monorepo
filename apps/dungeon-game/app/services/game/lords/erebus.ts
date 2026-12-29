/**
 * How Erebus fights: it goes into its own shadow and comes out of the wall, its hands close on the place where the
 * character was, and the dark it leaves on the floor hides what comes next.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** Both hands, thrown at whoever is close. */
const GRASP = {
	id: "erebus-grasp",
	kind: "sweep",
	windup: 0.65,
	rest: 1.1,
	cost: 24,
	range: { from: 0, to: 50 },
	reach: 54,
	arc: 0.9,
	time: 0.24,
	step: 60,
} as const;

/** The dark thrown in three. */
const GLOOM = {
	id: "erebus-gloom",
	kind: "shoot",
	shot: "gloom",
	windup: 0.75,
	rest: 1.1,
	cost: 26,
	range: { from: 40, to: 280 },
	speed: 120,
	count: 3,
	spread: 0.36,
	cooldown: 2,
} as const;

/** It goes under the floor and comes out of the wall nearest to the character. */
const THRESHOLD = {
	id: "erebus-threshold",
	kind: "dive",
	mark: "shade",
	...ANYWHERE,
	windup: 0.6,
	rest: 0.5,
	cost: 24,
	time: 1.1,
	radius: 28,
	at: "wall",
	cooldown: 6,
} as const;

/** The hands that close out of the floor, one after another. */
const HANDS = {
	id: "erebus-hands",
	kind: "slam",
	mark: "shade",
	at: "hero",
	shape: "chase",
	...ANYWHERE,
	windup: 0.85,
	rest: 1.3,
	cost: 30,
	radius: 18,
	count: 4,
	gap: 0.45,
	power: 0.8,
	leaves: { kind: "shade", lasts: 5 },
	cooldown: 6,
} as const;

/** The night that closes around the character and leaves only the middle free. */
const ECLIPSE = {
	id: "erebus-eclipse",
	kind: "slam",
	mark: "shade",
	at: "hero",
	shape: "ring",
	...ANYWHERE,
	windup: 1,
	rest: 1.7,
	cost: 34,
	radius: 22,
	count: 9,
	apart: 52,
	leaves: { kind: "shade", lasts: 5 },
	cooldown: 8,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = {
	...SUMMONS,
	id: "erebus-call",
	brings: ["wild-shadow", "wild-shadow"],
	most: 2,
} as const;

/** The lord of shadow. */
export const EREBUS: Lord = {
	species: lordly(
		{
			stratum: "frozen",
			grace: 12,
			power: 1.7,
			protection: 1.5,
			life: 14,
			keeps: { near: 50, far: 110 },
		},
		[
			{ manner: "distance", speed: 42, moves: [GRASP, GLOOM, THRESHOLD] },
			{
				manner: "distance",
				speed: 46,
				opens: "erebus-call",
				moves: [CALL, HANDS, GRASP, GLOOM, THRESHOLD],
			},
			{
				manner: "distance",
				speed: 52,
				opens: "erebus-eclipse",
				moves: [CALL, ECLIPSE, HANDS, GRASP, { ...GLOOM, count: 5 }, THRESHOLD],
			},
		],
	),
	nature: { weak: "light", resists: ["fire", "earth"], immune: "darkness" },
	servant: "wild-shadow",
	teaches: "shadow",
	flies: true,
};
