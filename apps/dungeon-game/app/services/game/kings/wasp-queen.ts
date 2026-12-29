/**
 * The wasp queen: she flies over her swarm, calls more of it, and then sends every wasp at the character at the same
 * time. Her order takes as long as her call, and a hit cuts either.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Her order: every wasp she has begins its swoop as it ends. */
const ORDER: Move = {
	...HORN,
	id: "swarm-dive",
	time: 0.3,
	rest: 1.8,
	orders: "swoop",
	cooldown: 8,
};

/** Her sting, for whoever gets close. */
const STING: Move = {
	id: "royal-sting",
	kind: "run",
	windup: 0.55,
	rest: 1.2,
	cost: 32,
	range: { from: 0, to: 66 },
	time: 0.36,
	speed: 220,
	touch: 15,
	effects: { poison: 3 },
};

/** A fan of stingers, with room to step between them. */
const STINGERS: Move = {
	id: "stingers",
	kind: "shoot",
	shot: "spine",
	windup: 0.75,
	rest: 1.3,
	cost: 32,
	range: { from: 40, to: 230 },
	speed: 130,
	count: 5,
	spread: 0.34,
	power: 0.8,
	effects: { poison: 2 },
	cooldown: 3,
};

/** The wasp queen. */
export const WASP_QUEEN: King = {
	species: {
		...REIGN,
		stratum: "forest",
		grace: 6,
		power: 1.5,
		protection: 0.9,
		life: 10,
		manner: "court",
		speed: 62,
		moves: [{ ...HORN, id: "hum", brings: ["wasp"], cooldown: 10 }, ORDER, STING],
		phases: [
			{
				manner: "court",
				speed: 62,
				moves: [
					{ ...HORN, id: "hum", brings: ["wasp", "wasp", "wasp", "wasp"], cooldown: 10 },
					ORDER,
					STING,
				],
			},
			{
				manner: "court",
				speed: 72,
				opens: "hum",
				moves: [
					{ ...HORN, id: "hum", brings: ["wasp", "wasp", "wasp", "wasp", "wasp"], cooldown: 10 },
					ORDER,
					STING,
					STINGERS,
				],
			},
		],
	},
	nature: { weak: "ice", resists: ["earth", "darkness"] },
	court: ["wasp"],
	realm: { strata: ["forest"] },
	waits: 4,
	flies: true,
};
