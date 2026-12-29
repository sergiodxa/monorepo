/**
 * The orc king: the one that never hides. It walks ahead of its own with an axe of two blades, and its shout calls more
 * of them and makes the ones already there furious, so they hit harder and run faster for some seconds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its axe: a wide blow with a step behind it. */
const CLEAVE: Move = {
	id: "cleave",
	kind: "sweep",
	windup: 0.65,
	rest: 1.2,
	cost: 28,
	range: { from: 0, to: 58 },
	reach: 44,
	arc: 1.2,
	time: 0.26,
	step: 120,
};

/** It runs with its shoulder first, and a wall stuns it. */
const CHARGE: Move = {
	id: "shoulder",
	kind: "run",
	windup: 0.7,
	rest: 1.2,
	cost: 34,
	range: { from: 60, to: 190 },
	time: 0.85,
	speed: 215,
	touch: 18,
	stun: 1.8,
	cooldown: 5,
	effects: { push: 1.4 },
};

/** It brings the axe down, and the floor breaks from it to the character. */
const QUAKE: Move = {
	id: "ground-split",
	kind: "slam",
	mark: "shock",
	at: "self",
	shape: "line",
	windup: 0.85,
	rest: 1.4,
	cost: 34,
	range: { from: 40, to: 150 },
	radius: 17,
	count: 6,
	gap: 0.11,
	apart: 25,
	power: 0.8,
	cooldown: 4,
};

/** The orc king. */
export const ORC_KING: King = {
	species: {
		...REIGN,
		stratum: "forge",
		power: 2,
		protection: 1.5,
		life: 12,
		manner: "approach",
		speed: 44,
		moves: [{ ...HORN, id: "war-shout", brings: ["orc"], cooldown: 13 }, CLEAVE, CHARGE],
		phases: [
			{
				manner: "approach",
				speed: 44,
				moves: [
					{ ...HORN, id: "war-shout", brings: ["orc", "orc-lancer"], rouses: 5, cooldown: 13 },
					CLEAVE,
					CHARGE,
				],
			},
			{
				manner: "approach",
				speed: 52,
				opens: "war-shout",
				moves: [
					{
						...HORN,
						id: "war-shout",
						brings: ["orc", "orc-warrior", "orc-lancer"],
						rouses: 7,
						cooldown: 13,
					},
					CLEAVE,
					CHARGE,
					QUAKE,
				],
			},
		],
	},
	nature: { weak: "lightning", resists: ["fire", "earth"] },
	court: ["orc", "orc-warrior", "orc-crossbow", "orc-mage"],
	realm: { styles: ["fortress"] },
	waits: 2,
};
