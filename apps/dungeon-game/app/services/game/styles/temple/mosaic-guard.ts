/**
 * The Mosaic Guard: a soldier made of the small stones of the floor, who waits as a picture on it. It falls apart
 * into them, and puts itself together under the feet of the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The Mosaic Guard. */
export const MOSAIC_GUARD = defineMonster({
	species: {
		role: "ambusher",
		stratum: "ruins",
		manner: "approach",
		speed: 36,
		sight: 112,
		power: 1.5,
		protection: 1.1,
		life: 1,
		patience: { base: 0.25, each: 0.3 },
		hides: true,
		moves: [
			{
				id: "stone-spear",
				kind: "sweep",
				windup: 0.5,
				rest: 1.05,
				cost: 28,
				range: { from: 0, to: 40 },
				reach: 38,
				arc: 0.55,
				time: 0.2,
				step: 60,
			},
			{
				id: "scatter",
				kind: "dive",
				mark: "rubble",
				windup: 0.45,
				rest: 1.2,
				cost: 36,
				range: { from: 40, to: 220 },
				blind: true,
				time: 1,
				radius: 15,
			},
		],
	},
	nature: { weak: "blunt", resists: ["slash", "earth"] },
	spoils: { arms: [{ type: "weapon", weapon: "spear" }, { type: "shield" }] },
	named: "stones",
	avoids: ["shadow", "embers"],
});
