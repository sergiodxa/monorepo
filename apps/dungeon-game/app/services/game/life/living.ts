/**
 * What a foe does by itself until it knows the character is there: it sleeps, or it is busy with something of its own.
 * One that sleeps only hears, which is what makes going slowly worth it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Foe } from "../types";

import { mindOf } from "../foes/mind";

import type { Busy } from "./state";

/** What a foe is busy with, or null for one that stands or has noticed the character. */
export function busyOf({ action, mind }: Pick<Foe, "action" | "mind">): Busy | null {
	return action.kind === "idle" ? (mind?.busy ?? null) : null;
}

/** Whether a foe sleeps or is at rest, so it only hears the character. */
export function isAsleep(foe: Foe): boolean {
	let doing = busyOf(foe)?.doing;
	return doing === "asleep" || doing === "idling";
}

/** The share of its sight a foe has left for the character, which is none asleep. */
export function heedOf(foe: Foe): number {
	return isAsleep(foe) ? 0 : 1;
}

/** Has a foe that has noticed nobody go on with what it was doing for a step. */
export function live(foe: Foe, seconds: number): void {
	let { busy } = mindOf(foe);
	if (busy !== null) busy.time += seconds;
}
