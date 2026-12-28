/**
 * The rat: small and quick, it lifts its tail and darts in, never alone. It is all nerve while the others are there, and
 * when one of them falls the rest run off for a moment.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/** The rat. */
export const RAT = defineMonster({
	species: {
		role: "swarm",
		grace: 7,
		stratum: "caves",
		manner: "circle",
		speed: 76,
		sight: 128,
		power: 1,
		protection: 0.2,
		life: 1,
		patience: { base: 0.5, each: 0.45 },
		moves: [
			{
				id: "gnaw",
				kind: "run",
				windup: 0.42,
				rest: 0.85,
				cost: 34,
				range: { from: 0, to: 62 },
				time: 0.3,
				speed: 220,
			},
		],
	},
	nature: { weak: "fire", resists: ["darkness", "wind"] },
	spoils: { part: "fang" },
	named: "beasts",
	missions: ["prey"],
});

/** How the others of a rat take its fall: the seconds they run for, and how near they have to be, in pixels. */
export const PANIC = { lasts: 1.2, near: 150 } as const;
