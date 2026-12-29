/**
 * The lizardman king: it fights behind a shell as wide as its body, which has to be gone around or broken, and at its order
 * every lizardman in the room advances at once with the spear ahead.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its order: every lizardman it has sets out toward the character as it ends. */
const ORDER: Move = {
	...HORN,
	id: "advance",
	time: 0.3,
	rest: 1.8,
	orders: "lizardman-advance",
	cooldown: 9,
};

/** Its halberd, thrust from behind the shield. */
const THRUST: Move = {
	id: "king-thrust",
	kind: "run",
	windup: 0.6,
	rest: 1.4,
	cost: 30,
	range: { from: 0, to: 88 },
	time: 0.34,
	speed: 230,
	touch: 16,
};

/** Its tail, all around, for whoever goes behind the shield. */
const TAIL: Move = {
	id: "king-tail",
	kind: "sweep",
	windup: 0.65,
	rest: 1.3,
	cost: 28,
	range: { from: 0, to: 44 },
	reach: 46,
	arc: Math.PI,
	time: 0.28,
	power: 0.8,
	cooldown: 3,
	effects: { drag: -40 },
};

/** The lizardman king. */
export const LIZARDMAN_KING: King = {
	species: {
		...REIGN,
		stratum: "ruins",
		power: 1.7,
		protection: 1.2,
		life: 11,
		shield: 1.5,
		turn: { shielded: 0.8, bare: 0.3 },
		manner: "approach",
		speed: 36,
		moves: [
			{ ...HORN, id: "marsh-bellow", brings: ["lizardman"], cooldown: 12 },
			ORDER,
			THRUST,
			TAIL,
		],
		phases: [
			{
				manner: "approach",
				speed: 36,
				moves: [
					{ ...HORN, id: "marsh-bellow", brings: ["lizardman", "lizardman"], cooldown: 12 },
					ORDER,
					THRUST,
					TAIL,
				],
			},
			{
				manner: "approach",
				speed: 46,
				opens: "marsh-bellow",
				moves: [
					{
						...HORN,
						id: "marsh-bellow",
						brings: ["lizardman", "lizardman", "lizardman"],
						cooldown: 12,
					},
					{ ...ORDER, cooldown: 7 },
					{ ...THRUST, next: TAIL.id },
					TAIL,
				],
			},
		],
	},
	nature: { weak: "ice", resists: ["water", "earth"] },
	court: ["lizardman"],
	realm: { styles: ["swamp"] },
};
