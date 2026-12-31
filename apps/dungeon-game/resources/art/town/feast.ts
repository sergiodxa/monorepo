/**
 * The feast of the town: poles with strings of lanterns across the square, and long tables with what each
 * person the character helped brought to them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Townsperson } from "~/app/services/game/types";

import { FEAST_POLES, FEAST_TABLES } from "~/app/services/game/neighborhood/square";

import type { Tiles } from "../tileset";

import { cut, join, named } from "../tileset";

import type { Stand } from "./build";

import { Stack } from "./build";
import { FEAST_DISHES } from "./feast/dishes";
import { FEAST_POLE } from "./feast/pole";
import { FEAST_TABLE } from "./feast/table";

/** The tiles only a feast uses. */
export const FEAST_TILES: Tiles = join(
	cut("feast-pole", FEAST_POLE),
	cut("feast-table", FEAST_TABLE),
	named("dish", FEAST_DISHES),
);

/** Which dish somebody brings, the same one at every feast. */
function dishOf(who: Townsperson): number {
	let [kind, number] = who.split("-");
	return (Number(number) + (kind === "neighbor" ? 0 : 2)) % FEAST_DISHES.frames.length;
}

/** How far down the middle of a string of lanterns hangs, in tiles. */
const SAG = 0.7;

/** The strings of lanterns from one pole to the next. */
function layStrings(): Stand[] {
	return FEAST_POLES.slice(1).map(({ column: to, row }, index) => {
		let from = FEAST_POLES[index]!.column;
		let stack = new Stack(row);
		for (let column = from + 0.5; column < to; column++) {
			let share = (column + 0.5 - from - 0.5) / (to - from);
			let lift = SAG * (1 - 4 * share * (1 - share));
			stack.put("lamp-garland", column, row - 1.9 - lift);
		}
		return stack.stand();
	});
}

/** Lays what a feast has besides its poles and tables: the lanterns, and a dish for each person who brought one. */
export function layFeast(hosts: ReadonlyArray<Townsperson>): Stand[] {
	let dishes = FEAST_TABLES.map(({ column, row }, table) => {
		let stack = new Stack(row);
		for (let [place, who] of hosts.filter((_, index) => index % 2 === table).entries()) {
			if (place < 3) stack.put(`dish-${dishOf(who)}`, column + place, row - 0.85);
		}
		return stack;
	});
	return [
		...layStrings(),
		...dishes.filter((_, table) => hosts.length > table).map((stack) => stack.stand()),
	];
}
