/**
 * The wight king: the slowest and best armored of all, in a cold that slows whoever stands near it. It walks up to the
 * character while its own come out of the ice, so the fight is about when to go in and when to leave.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Its sword: slow to rise and as wide as the cold around it. */
const BLADE: Move = {
	id: "frost-blade",
	kind: "sweep",
	windup: 0.8,
	rest: 1.5,
	cost: 28,
	range: { from: 0, to: 48 },
	reach: 46,
	arc: 1.3,
	time: 0.28,
	step: 60,
	effects: { slow: 2.5 },
};

/** Ice that comes out of the floor under the character. */
const GRASP: Move = {
	id: "grasp",
	kind: "slam",
	mark: "ice",
	at: "hero",
	windup: 0.85,
	rest: 1.3,
	cost: 30,
	range: { from: 48, to: 190 },
	radius: 18,
	power: 0.7,
	cooldown: 3,
	effects: { slow: 2.5 },
};

/** A ring of ice around it, with room to stand between its points. */
const RING: Move = {
	id: "ice-ring",
	kind: "slam",
	mark: "ice",
	at: "self",
	shape: "ring",
	windup: 0.95,
	rest: 1.6,
	cost: 36,
	range: { from: 0, to: 100 },
	radius: 17,
	count: 7,
	gap: 0,
	apart: 48,
	power: 0.8,
	cooldown: 6,
	effects: { slow: 2 },
};

/** The wight king. */
export const WIGHT_KING: King = {
	species: {
		...REIGN,
		stratum: "frozen",
		power: 1.9,
		protection: 2,
		life: 12,
		manner: "approach",
		speed: 26,
		moves: [{ ...HORN, id: "raise", brings: ["wisp"], cooldown: 12 }, BLADE, GRASP],
		phases: [
			{
				manner: "approach",
				speed: 26,
				moves: [
					{ ...HORN, id: "raise", brings: ["wisp", "wight", "wisp"], cooldown: 12 },
					BLADE,
					GRASP,
				],
			},
			{
				manner: "approach",
				speed: 31,
				opens: "raise",
				moves: [
					{ ...HORN, id: "raise", brings: ["wisp", "wight", "wisp", "wisp"], cooldown: 12 },
					RING,
					BLADE,
					GRASP,
				],
			},
		],
	},
	nature: { weak: "light", resists: ["ice", "darkness"] },
	court: ["wisp", "wight", "wisp"],
	realm: { styles: ["castle"] },
	chills: true,
};
