/**
 * How the Undine fights: she keeps the water between her and the character. Her waves carry whoever they reach away,
 * her whirl pulls them in, and the puddles both leave behind make every step slower.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Lord } from "./lord";

import { ANYWHERE, lordly, SUMMONS } from "./lord";

/** The wave that crosses the room and carries whoever it reaches along. */
const WAVE = {
	id: "undine-wave",
	kind: "slam",
	mark: "wave",
	at: "self",
	shape: "line",
	...ANYWHERE,
	windup: 0.9,
	rest: 1.2,
	cost: 28,
	radius: 17,
	widens: 2,
	count: 8,
	gap: 0.09,
	apart: 25,
	effects: { drag: -60, soak: 3 },
	leaves: { kind: "puddle", lasts: 6 },
	cooldown: 3,
} as const;

/** Drops thrown apart. */
const DROPS = {
	id: "undine-drops",
	kind: "shoot",
	shot: "water",
	windup: 0.65,
	rest: 1,
	cost: 24,
	range: { from: 40, to: 260 },
	speed: 135,
	count: 3,
	spread: 0.32,
	power: 0.8,
	effects: { soak: 3 },
} as const;

/** Her two waves closing around her, for whoever is close. */
const EMBRACE = {
	id: "undine-embrace",
	kind: "sweep",
	windup: 0.6,
	rest: 1.2,
	cost: 24,
	range: { from: 0, to: 44 },
	reach: 50,
	arc: Math.PI,
	time: 0.32,
	power: 0.8,
	effects: { push: 1.2, soak: 3 },
	cooldown: 2,
} as const;

/** She sinks into the water and comes up under the character. */
const SPRING = {
	id: "undine-spring",
	kind: "dive",
	mark: "wave",
	...ANYWHERE,
	windup: 0.6,
	rest: 1.5,
	cost: 28,
	time: 1.3,
	radius: 30,
	effects: { soak: 3, push: 0.8 },
	cooldown: 6,
} as const;

/** The whirl that turns around her and pulls whoever is in it. */
const WHIRL = {
	id: "undine-whirl",
	kind: "slam",
	mark: "wave",
	at: "self",
	shape: "ring",
	...ANYWHERE,
	windup: 1,
	rest: 1.4,
	cost: 30,
	radius: 26,
	count: 10,
	apart: 80,
	power: 0.7,
	effects: { drag: 50, soak: 3 },
	leaves: { kind: "puddle", lasts: 6 },
	cooldown: 8,
} as const;

/** The call, which brings two of the elementals that serve it. */
const CALL = {
	...SUMMONS,
	id: "undine-call",
	brings: ["wild-water", "wild-water"],
	most: 2,
} as const;

/** The lady of the water. */
export const UNDINE: Lord = {
	species: lordly(
		{
			stratum: "ruins",
			grace: 11,
			power: 1.6,
			protection: 1.5,
			life: 14,
			keeps: { near: 70, far: 130 },
		},
		[
			{ manner: "distance", speed: 44, moves: [EMBRACE, WAVE, DROPS] },
			{
				manner: "distance",
				speed: 48,
				opens: "undine-call",
				moves: [CALL, SPRING, EMBRACE, WAVE, DROPS],
			},
			{
				manner: "distance",
				speed: 54,
				opens: "undine-whirl",
				moves: [CALL, WHIRL, SPRING, EMBRACE, { ...WAVE, windup: 0.8 }, { ...DROPS, count: 5 }],
			},
		],
	),
	nature: { weak: "lightning", resists: ["earth", "wind"], immune: "water" },
	servant: "wild-water",
	teaches: "cyclops",
};
