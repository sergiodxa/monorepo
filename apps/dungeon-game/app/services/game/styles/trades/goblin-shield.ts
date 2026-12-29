/**
 * The goblin with a shield: it walks ahead of the others behind the lid of a pot and shoves with it. Once the lid breaks its
 * courage goes too, and it runs for some seconds.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The goblin with a shield. */
export const GOBLIN_SHIELD = defineMonster({
	species: {
		role: "armored",
		stratum: "caves",
		manner: "approach",
		speed: 44,
		sight: 128,
		power: 1.1,
		protection: 0.7,
		life: 1,
		shield: 1,
		turn: { shielded: 0.55, bare: 0.2 },
		patience: { base: 0.3, each: 0.35 },
		moves: [
			{
				id: "lid-bash",
				kind: "run",
				windup: 0.5,
				rest: 1.05,
				cost: 28,
				range: { from: 0, to: 56 },
				time: 0.26,
				speed: 190,
				effects: { push: 1.2 },
			},
		],
	},
	nature: { weak: "slash", resists: ["earth", "blunt"] },
	spoils: { part: "ear", arms: [{ type: "shield" }] },
	named: "folk",
	roams: "anywhere",
});

/** The seconds it runs for once its lid is broken. */
export const LID = { runs: 3 } as const;
