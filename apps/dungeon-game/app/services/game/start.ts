/**
 * How everything is before the first step: a playthrough with nothing done yet, the character rested,
 * and the buttons when nobody holds them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Effects } from "./progress";
import type { Controls, Hero, Progress, Vector } from "./types";
import type { WorldProgress } from "./world/types";

import { DAY, REPUTATION } from "./balance";
import { newBestiary } from "./bestiary/state";
import { noCheats } from "./cheats/state";
import { noCompany } from "./companions/state";
import { newEconomy } from "./economy/state";
import { HOME_DOOR } from "./floor";
import { guardOf, protectionOf, startingBelt, startingGear } from "./gear";
import { newGrowth } from "./growth/layers";
import { newGuildmates } from "./guildmates/stories";
import { newBag, newChest } from "./inventory";
import { noJobs } from "./jobs";
import { newLibrary } from "./library";
import { noMagic } from "./magic/progress";
import { newMarket } from "./market";
import { noMounts } from "./mounts/state";
import { newNeighborhood } from "./neighborhood/state";
import { noNotices } from "./notices";
import { noAttributes } from "./progress";
import { noRequests } from "./requests/state";
import { noRivals } from "./rivals/state";
import { noVeterans } from "./veterans/state";
import { noFindings } from "./weaknesses";
import { newWorld } from "./world/memory";

/** Buttons nobody is holding. */
export const NO_CONTROLS: Controls = {
	move: { x: 0, y: 0 },
	right: false,
	left: false,
	dodge: false,
	run: false,
	item: false,
};

/** Where the character wakes up, and where they stand once they come in through a door. */
export const HOME_SPOT = {
	bed: { x: 122, y: 112 },
	door: { x: HOME_DOOR.x, y: HOME_DOOR.y - 10 },
} as const;

/**
 * A rested character standing at a point. Armor, shield and potions are read from the playthrough each
 * time, so what the character wears and what is saved are always the same.
 */
export function createHero(at: Vector, progress: Progress, effects: Effects): Hero {
	return {
		...at,
		facing: "down",
		action: { kind: "free" },
		stamina: effects.stamina,
		breath: 0,
		get armor() {
			return protectionOf(progress.gear);
		},
		get shield() {
			return guardOf(progress.gear).condition;
		},
		guard: null,
		wounds: 0,
		get potions() {
			return progress.belt.potions;
		},
		safe: 0,
		burning: 0,
		slowed: 0,
		poisoned: 0,
		venom: 0,
		aim: null,
		chain: { right: 0, left: 0, time: 0 },
		combo: { hits: 0, time: 0 },
		buffer: null,
		walked: 0,
		moving: false,
		held: 0,
		evaded: null,
	};
}

/**
 * What a new playthrough has: the armor worn, until a god and the Guild give the rest. Its `world` says
 * which dungeon it goes into and whether the character has one life; without it, it is a normal one that
 * nobody fell in before.
 */
export function newProgress({
	world = newWorld({ seed: 0, run: "" }),
}: { world?: WorldProgress } = {}): Progress {
	return {
		god: null,
		registered: false,
		reputation: REPUTATION.start,
		jobs: noJobs(),
		day: 1,
		time: DAY.first,
		attributes: noAttributes(),
		pending: noAttributes(),
		crystals: 0,
		coins: 0,
		gear: { ...startingGear(), right: null, left: null },
		belt: { ...startingBelt(), potions: 0 },
		bag: newBag(),
		chest: newChest(),
		bags: [],
		rivals: noRivals(),
		veterans: noVeterans(),
		market: newMarket(),
		opened: [],
		made: 0,
		deepest: 0,
		passages: [],
		world,
		economy: newEconomy(),
		hasGlow: false,
		magic: noMagic(),
		library: newLibrary(),
		growth: newGrowth(),
		cheats: noCheats(),
		mounts: noMounts(),
		knowsGems: false,
		strayPieces: 0,
		settled: null,
		findings: noFindings(),
		guildmates: newGuildmates(),
		company: noCompany(),
		requests: noRequests(),
		inn: 0,
		neighborhood: newNeighborhood(),
		notices: noNotices(),
		bestiary: newBestiary(),
	};
}
