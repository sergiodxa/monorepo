/**
 * The lamia queen: her coil closes around whoever she catches and keeps them in place while the others come. Rolling out
 * of it opens it, and so does any hit on her.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Move } from "../foes/moves";

import type { King } from "./king";

import { EMBRACE } from "./balance";
import { HORN, REIGN } from "./king";

/** Her tail, which sweeps farther than that of any other lamia. */
const TAIL: Move = {
	id: "queen-tail",
	kind: "sweep",
	windup: 0.6,
	rest: 1.2,
	cost: 28,
	range: { from: 0, to: 58 },
	reach: 54,
	arc: 1.4,
	time: 0.28,
	step: 60,
	effects: { drag: -36 },
};

/** The lunge that closes her coil on whoever it reaches. */
const COIL: Move = {
	id: "queen-coil",
	kind: "run",
	windup: 0.9,
	rest: 1.5,
	cost: 34,
	range: { from: 0, to: 96 },
	time: 0.42,
	speed: 230,
	touch: 16,
	power: 0.4,
	cooldown: 7,
	effects: { slow: 0.5 },
};

/** Three drops of venom for whoever stays away. */
const VENOM: Move = {
	id: "queen-venom",
	kind: "shoot",
	shot: "venom",
	windup: 0.75,
	rest: 1.3,
	cost: 30,
	range: { from: 50, to: 220 },
	speed: 135,
	count: 3,
	spread: 0.4,
	power: 0.7,
	cooldown: 3.5,
	effects: { poison: 3 },
};

/** The lamia queen. */
export const LAMIA_QUEEN: King = {
	species: {
		...REIGN,
		stratum: "ruins",
		power: 1.7,
		protection: 1.4,
		life: 11,
		manner: "approach",
		speed: 42,
		moves: [{ ...HORN, id: "queen-hiss", brings: ["lamia"], cooldown: 13 }, COIL, TAIL],
		phases: [
			{
				manner: "approach",
				speed: 42,
				moves: [
					{ ...HORN, id: "queen-hiss", brings: ["lamia", "lamia"], cooldown: 13 },
					COIL,
					TAIL,
				],
			},
			{
				manner: "approach",
				speed: 50,
				opens: "queen-hiss",
				moves: [
					{ ...HORN, id: "queen-hiss", brings: ["lamia", "lamia", "lamia"], cooldown: 13 },
					COIL,
					VENOM,
					TAIL,
				],
			},
		],
	},
	nature: { weak: "ice", resists: ["water", "darkness"] },
	court: ["lamia"],
	realm: { styles: ["serpents"] },
	waits: 2,
	coils: { move: COIL.id, ...EMBRACE },
};
