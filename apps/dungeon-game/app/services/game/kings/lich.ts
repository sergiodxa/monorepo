/**
 * The lich, king of the skeletons: it keeps its distance, and its call gets the ones that fell up again
 * where they lie, without end. Past half of its life the floor breaks after the character too.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { HORN, REIGN } from "./king";

/** Three bolts of its staff, with room to step between them. */
const BOLTS: Move = {
	id: "bolts",
	kind: "shoot",
	shot: "bolt",
	windup: 0.75,
	rest: 1.3,
	cost: 30,
	range: { from: 0, to: 230 },
	speed: 125,
	count: 3,
	spread: 0.4,
	cooldown: 2.4,
};

/** Its staff, for whoever gets close. */
const STAFF: Move = {
	id: "staff",
	kind: "sweep",
	windup: 0.6,
	rest: 1.2,
	cost: 26,
	range: { from: 0, to: 34 },
	reach: 36,
	arc: 1.3,
	time: 0.24,
	power: 0.8,
};

/** The lich. */
export const LICH: King = {
	species: {
		...REIGN,
		stratum: "caves",
		power: 1.6,
		protection: 1,
		life: 10,
		manner: "court",
		speed: 36,
		moves: [{ ...HORN, id: "raise", brings: ["skeleton"], cooldown: 11 }, BOLTS, STAFF],
		phases: [
			{
				manner: "court",
				speed: 36,
				moves: [
					{
						...HORN,
						id: "raise",
						brings: ["skeleton", "skeleton-lancer", "skeleton"],
						cooldown: 11,
					},
					BOLTS,
					STAFF,
				],
			},
			{
				manner: "court",
				speed: 42,
				opens: "raise",
				moves: [
					{
						...HORN,
						id: "raise",
						brings: ["skeleton", "skeleton-lancer", "skeleton", "skeleton-lancer"],
						cooldown: 11,
					},
					BOLTS,
					STAFF,
					{
						id: "graves",
						kind: "slam",
						mark: "rubble",
						at: "hero",
						shape: "chase",
						windup: 0.85,
						rest: 1.2,
						cost: 32,
						range: { from: 0, to: 300 },
						blind: true,
						radius: 17,
						count: 3,
						gap: 0.5,
						power: 0.8,
						cooldown: 6,
					},
				],
			},
		],
	},
	nature: { weak: "blunt", resists: ["ice", "earth"], immune: "darkness" },
	court: ["skeleton", "skeleton-mage", "skeleton", "archer", "skeleton-lancer", "guard"],
	realm: { styles: ["catacombs"] },
	raises: true,
};
