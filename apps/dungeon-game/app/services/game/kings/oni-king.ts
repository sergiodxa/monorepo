/**
 * The oni king: its club is as long as another oni, and where it falls the floor breaks open ahead of it and stays broken for
 * a moment. It is slow to lift it again, and that is when to reach it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its club from side to side. */
const SWING: Move = {
	id: "king-club",
	kind: "sweep",
	windup: 0.75,
	rest: 1.4,
	cost: 28,
	range: { from: 0, to: 56 },
	reach: 54,
	arc: 1.25,
	time: 0.28,
	step: 70,
	effects: { drag: -44 },
};

/** Its club straight down: the floor opens from it toward the character, wider with each step. */
const BREAK: Move = {
	id: "floor-break",
	kind: "slam",
	mark: "rubble",
	at: "self",
	shape: "line",
	windup: 0.95,
	rest: 1.9,
	cost: 34,
	range: { from: 30, to: 150 },
	radius: 13,
	count: 5,
	gap: 0.12,
	apart: 27,
	widens: 3,
	lasts: 0.8,
	power: 0.8,
	cooldown: 4,
	effects: { stun: 0.3 },
};

/** The floor broken all around it, with room to stand between the pieces. */
const QUAKE: Move = {
	id: "mountain-quake",
	kind: "slam",
	mark: "rubble",
	at: "self",
	shape: "ring",
	windup: 1,
	rest: 1.9,
	cost: 36,
	range: { from: 0, to: 100 },
	radius: 18,
	count: 6,
	gap: 0,
	apart: 50,
	power: 0.8,
	cooldown: 6,
};

/** The oni king. */
export const ONI_KING: King = {
	species: {
		...REIGN,
		stratum: "frozen",
		power: 2,
		protection: 1.7,
		life: 12,
		manner: "approach",
		speed: 32,
		moves: [{ ...HORN, id: "great-laugh", brings: ["oni"], cooldown: 14 }, BREAK, SWING],
		phases: [
			{
				manner: "approach",
				speed: 32,
				moves: [{ ...HORN, id: "great-laugh", brings: ["oni", "oni"], cooldown: 14 }, BREAK, SWING],
			},
			{
				manner: "approach",
				speed: 38,
				opens: "great-laugh",
				moves: [
					{ ...HORN, id: "great-laugh", brings: ["oni", "oni", "oni"], cooldown: 14 },
					QUAKE,
					BREAK,
					SWING,
				],
			},
		],
	},
	nature: { weak: "light", resists: ["fire", "darkness"] },
	court: ["oni"],
	realm: { styles: ["mountain"] },
	waits: 1,
};
