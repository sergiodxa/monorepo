/**
 * What the character does at the ranch: every animal they calmed lives there, and the one they pick comes along on
 * the next trips. The town has it from the first one on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Progress } from "../types";
import type { WorldFixture } from "../world/types";

import { mountOf } from "./riding";

/** Whether the town has the ranch, which there is somebody to visit in. */
export function hasRanch({ mounts }: Pick<Progress, "mounts">): boolean {
	return mounts.found.length > 0;
}

/** What the button finds in the field: each animal, wherever it is now. */
export function grazersIn({ herd, room }: Pick<Game, "herd" | "room">): WorldFixture[] {
	if (room.isRanch !== true) return [];
	return herd.grazers.map(({ mount, x, y }) => ({ kind: "grazer", mount, x, y }));
}

/** Picks the animal that comes along from now on. */
export function chooseMount(game: Game, { mount, x, y }: WorldFixture): void {
	let { progress } = game;
	if (mount === undefined || !progress.mounts.found.includes(mount)) return;
	let isAlready = mountOf(progress) === mount;
	progress.mounts.chosen = mount;
	game.emit(isAlready ? "mount-same" : "mount-chosen", { x, y }, { mount });
}

/** Tells of the ranch, the first time the character comes out to the streets with somebody in it. */
export function tellRanch(game: Game): void {
	let { hero, progress } = game;
	if (progress.mounts.isRanchTold || !hasRanch(progress)) return;
	progress.mounts.isRanchTold = true;
	game.emit("ranch-opened", hero);
}
