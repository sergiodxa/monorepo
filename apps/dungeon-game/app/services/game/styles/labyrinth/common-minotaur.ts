/**
 * The Minotaur that walks the halls once Asterion has fallen: up to three charges in a row, each aimed anew. A charge
 * that ends in a wall or a pillar leaves it stunned, and the pillar in pieces.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { RunMove } from "../../foes/moves";

import { defineMonster } from "../monster";

/** What its three charges share. */
const CHARGE = {
	kind: "run",
	windup: 0.45,
	rest: 2.2,
	cost: 26,
	range: { from: 0, to: 230 },
	time: 0.75,
	speed: 235,
	touch: 16,
	stun: 2,
	breaks: true,
	effects: { push: 1 },
} as const satisfies Omit<RunMove, "id">;

/** The Minotaur of the halls. */
export const COMMON_MINOTAUR = defineMonster({
	species: {
		role: "rusher",
		stratum: "caves",
		manner: "approach",
		speed: 44,
		sight: 170,
		power: 1.7,
		protection: 1.3,
		life: 1.7,
		grace: 6,
		patience: { base: 0.4, each: 0.4 },
		moves: [
			{
				...CHARGE,
				id: "minotaur-charge",
				windup: 0.85,
				range: { from: 36, to: 230 },
				next: "minotaur-again",
			},
			{ ...CHARGE, id: "minotaur-again", follow: true, next: "minotaur-last" },
			{ ...CHARGE, id: "minotaur-last", follow: true },
			{
				id: "minotaur-horns",
				kind: "sweep",
				windup: 0.55,
				rest: 1,
				cost: 28,
				range: { from: 0, to: 36 },
				reach: 34,
				arc: 1.2,
				time: 0.22,
				power: 0.8,
				effects: { push: 1 },
			},
		],
	},
	nature: { weak: "pierce", resists: ["blunt", "darkness"] },
	spoils: { part: "hide" },
	named: "beasts",
	missions: ["upright", "champion"],
	avoids: ["shadow"],
});
