/**
 * How the town sees the character: the standing a score of reputation gives, what it does to prices, and
 * how it moves. The church, the jobs and the shops all read it from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Progress } from "./types";

import { STANDINGS, SURCHARGE } from "./balance";

/** The standings, from the worst to the best. */
export const STANDING_ORDER = ["bad", "neutral", "good", "excellent"] as const;

/** How the town treats the character. */
export type Standing = (typeof STANDING_ORDER)[number];

/** The standing a score of reputation gives. */
export function standingOf(reputation: number): Standing {
	let reached = STANDING_ORDER.filter((standing) => reputation >= STANDINGS[standing]);
	return reached.at(-1) ?? "bad";
}

/** Whether the character is seen at least as well as a standing. */
export function hasStanding({ reputation }: Progress, least: Standing): boolean {
	return reputation >= STANDINGS[least];
}

/** What every price is multiplied by for the character. */
export function surchargeOf({ reputation }: Progress): number {
	return SURCHARGE[standingOf(reputation)];
}

/** Moves the reputation by some points, always within 0 and 100. */
export function moveReputation(progress: Progress, points: number): void {
	progress.reputation = Math.min(100, Math.max(0, progress.reputation + points));
}
