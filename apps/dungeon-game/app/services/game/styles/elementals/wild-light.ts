/**
 * The wild elemental of light: it hardly fights and never fights alone if it can. It mends the ones around it, and its flash
 * slows whoever comes for it, so it is the first to look for in a group.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The wild elemental of light. */
export const WILD_LIGHT = defineMonster({
	species: {
		role: "caller",
		stratum: "ruins",
		manner: "distance",
		speed: 46,
		sight: 150,
		power: 1.3,
		protection: 0.4,
		life: 1,
		patience: { base: 0.5, each: 0.4 },
		keeps: { near: 62, far: 112 },
		moves: [
			{
				id: "mending",
				kind: "call",
				windup: 0.6,
				rest: 1.2,
				cost: 30,
				range: { from: 0, to: 190 },
				time: 0.5,
				mends: 0.35,
				rouses: 3,
				when: "together",
				cooldown: 7,
			},
			{
				id: "flash",
				kind: "slam",
				mark: "beam",
				at: "self",
				windup: 0.8,
				rest: 1.6,
				cost: 34,
				range: { from: 0, to: 50 },
				radius: 48,
				power: 0.8,
				effects: { slow: 1.4 },
			},
			{
				id: "light-column",
				kind: "slam",
				mark: "beam",
				at: "hero",
				windup: 0.85,
				rest: 1.3,
				cost: 32,
				range: { from: 50, to: 170 },
				radius: 16,
			},
		],
	},
	nature: { weak: "darkness", resists: ["light", "lightning"] },
	spoils: { part: "ear" },
	named: "spirits",
	roams: "anywhere",
	flies: true,
});
