/**
 * The Tide Priest: it keeps its distance, rolls a wave over the floor that carries away whoever it catches, and
 * sings to its own, who grow stronger for as long as they stood in water when the hymn ended.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The hymn: how long those in the water stay stronger, its pause, and how soon it looks for them again. */
export const HYMN = { id: "tide-hymn", rouses: 6, rest: 1, waits: 0.2 } as const;

/** The Tide Priest. */
export const TIDE_PRIEST = defineMonster({
	species: {
		role: "caller",
		stratum: "ruins",
		manner: "distance",
		speed: 46,
		sight: 156,
		power: 1.1,
		protection: 0.6,
		life: 1,
		patience: { base: 0.35, each: 0.3 },
		keeps: { near: 78, far: 120 },
		moves: [
			{
				id: HYMN.id,
				kind: "call",
				windup: 0.6,
				rest: HYMN.rest,
				cost: 30,
				range: { from: 0, to: 400 },
				blind: true,
				time: 0.8,
				rouses: HYMN.rouses,
				cooldown: 9,
				when: "together",
			},
			{
				id: "tide-wave",
				kind: "slam",
				mark: "wave",
				at: "self",
				windup: 0.8,
				rest: 1.25,
				cost: 36,
				range: { from: 0, to: 122 },
				radius: 16,
				count: 5,
				gap: 0.14,
				shape: "line",
				apart: 25,
				effects: { drag: -44 },
			},
		],
	},
	nature: { weak: "lightning", resists: ["water", "wind"] },
	spoils: { arms: [{ type: "weapon", weapon: "staff" }] },
	named: "spirits",
	avoids: ["shadow", "embers"],
});
