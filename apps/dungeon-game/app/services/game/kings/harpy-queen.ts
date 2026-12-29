/**
 * The harpy queen: her screech throws whoever is close away from her, and before they have their feet under them she comes
 * down with her claws. The dive leaves her on the floor of the room, out of breath.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Her dive, claws first, from as far as her screech throws somebody. */
const TALONS: Move = {
	id: "royal-talons",
	kind: "run",
	windup: 0.6,
	rest: 1.7,
	cost: 34,
	range: { from: 40, to: 180 },
	time: 0.6,
	speed: 265,
	touch: 16,
	cooldown: 3,
};

/** Her screech, which hurts little and pushes far, and which her dive follows. */
const SCREECH: Move = {
	id: "screech",
	kind: "sweep",
	windup: 0.75,
	rest: 1.2,
	cost: 26,
	range: { from: 0, to: 66 },
	reach: 72,
	arc: Math.PI,
	time: 0.3,
	power: 0.4,
	cooldown: 5,
	next: TALONS.id,
	effects: { drag: -72 },
};

/** Two fans of feathers, one after the other. */
const PLUMES: Move = {
	id: "royal-plumes",
	kind: "shoot",
	shot: "feather",
	windup: 0.75,
	rest: 1.4,
	cost: 34,
	range: { from: 60, to: 240 },
	speed: 150,
	count: 5,
	spread: 0.34,
	times: 2,
	gap: 0.45,
	power: 0.7,
	cooldown: 4,
};

/** The harpy queen. */
export const HARPY_QUEEN: King = {
	species: {
		...REIGN,
		stratum: "forest",
		grace: 6,
		power: 1.6,
		protection: 0.9,
		life: 11,
		manner: "court",
		speed: 60,
		moves: [{ ...HORN, id: "nest-call", brings: ["harpy"], cooldown: 12 }, SCREECH, TALONS],
		phases: [
			{
				manner: "court",
				speed: 60,
				moves: [
					{ ...HORN, id: "nest-call", brings: ["harpy", "harpy"], cooldown: 12 },
					SCREECH,
					TALONS,
				],
			},
			{
				manner: "court",
				speed: 68,
				opens: "nest-call",
				moves: [
					{ ...HORN, id: "nest-call", brings: ["harpy", "harpy", "harpy"], cooldown: 12 },
					SCREECH,
					PLUMES,
					TALONS,
				],
			},
		],
	},
	nature: { weak: "lightning", resists: ["wind", "light"] },
	court: ["harpy"],
	realm: { styles: ["aerie"] },
	waits: 2,
	flies: true,
};
