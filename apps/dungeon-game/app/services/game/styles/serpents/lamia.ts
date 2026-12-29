/**
 * The Lamia: a guard of the temple from the waist up and a snake below it. Her tail sweeps the floor, and her coil closes on
 * whoever is near and squeezes until they roll out of it or hit her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineMonster } from "../monster";

/**
 * Her coil: its move, the seconds it holds for, the ones between two squeezes, the power of each one, and the seconds
 * she rests for once it is open.
 */
export const COIL = {
	move: "lamia-coil",
	holds: 3,
	squeezes: 0.95,
	power: 0.55,
	rests: 1.6,
} as const;

/** The Lamia. */
export const LAMIA = defineMonster({
	species: {
		role: "rusher",
		stratum: "ruins",
		manner: "approach",
		speed: 50,
		sight: 134,
		power: 1.7,
		protection: 1.5,
		life: 1,
		patience: { base: 0.35, each: 0.35 },
		moves: [
			{
				id: "lamia-tail",
				kind: "sweep",
				windup: 0.55,
				rest: 1,
				cost: 28,
				range: { from: 0, to: 46 },
				reach: 42,
				arc: 1.4,
				time: 0.26,
				step: 50,
				effects: { push: 0.8 },
			},
			{
				id: COIL.move,
				kind: "run",
				windup: 0.85,
				rest: 1.4,
				cost: 36,
				range: { from: 0, to: 74 },
				time: 0.36,
				speed: 215,
				power: 0.4,
				cooldown: 5,
				effects: { slow: 0.5 },
			},
		],
	},
	nature: { weak: "ice", resists: ["water", "slash"] },
	spoils: { part: "hide", arms: [{ type: "accessory", shape: "amulet" }] },
	named: "folk",
	avoids: ["shadow"],
});
