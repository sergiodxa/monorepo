/**
 * The feast of the town, which comes back every so many days and lasts one. It always happens, and whoever
 * the character helped since the last one brings something to the tables.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Progress, Townsperson } from "../types";
import type { WorldFixture } from "../world/types";

import { addItem } from "../belt";
import { beltRoom } from "../trade";

import { FEAST } from "./balance";
import { FEAST_TABLES } from "./square";

/** The day of the first feast from a day on, which may be that same day. */
export function nextFeast(day: number): number {
	let turns = Math.max(0, Math.ceil((day - FEAST.first) / FEAST.every));
	return FEAST.first + turns * FEAST.every;
}

/** Whether there is a feast on a day. */
export function isFeast(day: number): boolean {
	return nextFeast(day) === day;
}

/** Notes that the character helped somebody, who remembers it at the next feast. */
export function noteHelped(progress: Progress, who: Townsperson): void {
	let { day, neighborhood } = progress;
	let others = neighborhood.helped.filter((one) => one.who !== who);
	neighborhood.helped = [...others, { who, day }];
}

/** Whoever brings something to the feast of today or the next one: everybody helped since the last. */
export function hostsOf({ day, neighborhood }: Progress): Townsperson[] {
	let last = nextFeast(day) - FEAST.every;
	return neighborhood.helped.filter((one) => one.day >= last).map(({ who }) => who);
}

/** The places at the tables where the character can sit down to eat, on the day of the feast. */
export function seatsOf({ day, neighborhood }: Progress, tile: number): WorldFixture[] {
	if (!isFeast(day)) return [];
	return FEAST_TABLES.map(({ column, row }) => ({
		kind: "feast",
		x: (column + 1.5) * tile,
		y: (row + 1) * tile + 6,
		used: neighborhood.ate === day,
	}));
}

/** Has the character eat with everybody, once a feast: somebody puts a potion on their belt, or some coins in their pocket. */
export function eat(game: Game): void {
	let { hero, progress } = game;
	let { day, neighborhood } = progress;
	if (!isFeast(day) || neighborhood.ate === day) return;
	neighborhood.ate = day;
	if (beltRoom(progress, "potion") > 0) {
		addItem(progress.belt, "potion", 1);
		game.emit("feasted", hero, { potions: 1 });
		return;
	}
	progress.coins += FEAST.coins;
	game.emit("feasted", hero, { coins: FEAST.coins });
}
