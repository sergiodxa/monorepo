/**
 * How much more a king weighs the deeper it rules. The armor and the weapons of a character grow faster than
 * a foe does, so deep down a king hits harder than its floor says and its life bar gives way little by little.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { between } from "../foes/depth";

import { BY_DEPTH } from "./balance";

/** What a life bar loses at most, as shares of it. */
export interface BarLimits {
	/** With one hit, however strong it is. */
	most: number;
	/** With what fire and poison take for each wound they would cost a foe without a bar. */
	ailing: number;
}

/** A king on a floor: what multiplies its power, the power of those who serve it and its rests, and how its bar gives way. */
export interface Reign extends BarLimits {
	/** The most that serve it at once. */
	court: number;
	might: number;
	serving: number;
	/** What multiplies the power of the ones who hold the other rooms of its floor. */
	garrison: number;
	rests: number;
}

/** The numbers of a king on a floor. */
export function reignAt(floor: number): Reign {
	let { ailing, court, floors, might, most, rests, serving, garrison } = BY_DEPTH;
	return {
		ailing: between(floors, ailing, floor),
		court: Math.round(between(floors, court, floor)),
		might: between(floors, might, floor),
		most: between(floors, most, floor),
		rests: between(floors, rests, floor),
		serving: between(floors, serving, floor),
		garrison: between(floors, garrison, floor),
	};
}
