/**
 * The inn of the adventurers, a building of the town that nobody opens until there is somebody to sleep in
 * it. It grows with every adventurer brought home safe, and never goes back.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Progress } from "./types";

import { INN_GUESTS } from "./neighborhood/balance";

/** How the inn can be, from the first to the last. */
export const INN_STAGES = ["closed", "repairs", "open", "lit"] as const;

/** How far along the inn is. */
export type InnStage = (typeof INN_STAGES)[number];

/** How the inn is once some adventurers were brought home safe. */
export function innStage({ inn }: Pick<Progress, "inn">): InnStage {
	let reached = INN_STAGES.filter((stage) => inn >= INN_GUESTS[stage]);
	return reached.at(-1) ?? "closed";
}

/** Counts one more adventurer brought home safe, which the inn grows with. */
export function thankInn(progress: Pick<Progress, "inn">): void {
	progress.inn++;
}
