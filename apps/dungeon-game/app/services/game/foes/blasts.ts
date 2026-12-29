/**
 * A foe that blows up: it goes with its own blast, which spares nobody around it. A live bomb whose fuse runs out does
 * it, and so does a piece of a crimson slime left alone for too long.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../combat";
import type { Game } from "../engine";
import type { Foe } from "../types";

import { blowOf } from "../last-blow";

import { mindOf } from "./mind";
import { powerOf } from "./state";

/** A blast: how far it reaches, the share of the power of its foe it lands with, and what it multiplies on other foes. */
export interface Blast {
	radius: number;
	power: number;
	foes: number;
	burn: number;
}

/** The power a foe that blows up takes from its own blast, past anything it wears. */
const WHOLE = 1e9;

/** The foes that have blown up and are about to go with their blast. */
const BLOWN = new WeakSet<Foe>();

/** Whether a foe has blown up already. */
export function isBlown(foe: Foe): boolean {
	return BLOWN.has(foe);
}

/** Blows a foe up where it stands. The blast lands on this same step, on the foe too. */
export function blowUp(game: Game, foe: Foe, { burn, foes, power, radius }: Blast): void {
	BLOWN.add(foe);
	mindOf(foe).marks = [];
	(game.room.bursts ??= []).push({
		x: foe.x,
		y: foe.y,
		kind: "burst",
		radius,
		time: 0,
		lands: 0,
		lasts: 0,
		power: powerOf(foe) * power,
		effects: { burn },
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
		foes,
		damage: "fire",
	});
	game.emit("burst", foe, { radius });
}

/** The hit that takes away a foe that has blown up: whole, and of no type it could resist. */
export function wholeHit({ direction }: Hit): Hit {
	return { power: WHOLE, direction };
}
