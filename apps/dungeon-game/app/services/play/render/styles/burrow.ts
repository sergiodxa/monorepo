/**
 * The soft ground of the burrow in a room: its loose earth, the cracks that run under whoever stands on it, and the holes
 * it leaves.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Patches } from "~/app/services/game/styles/crypt/patches";

import { strainOn } from "~/app/services/game/styles/burrow/craft";
import { middleOf } from "~/app/services/game/styles/burrow/soft-ground";
import { patchTileAt } from "~/resources/art/styles/crypt/patches";

import { nearness } from "../../event-sounds";

import type { StyleStage } from "./stage";

import { cornerOf } from "./draw";

/** The share of the time it holds after which its cracks reach the edges. */
const LATE = 0.5;

/** The detail in a room. */
export const BURROW_STAGE: StyleStage<Patches> = {
	sounds: ["burrow-cracks"],
	/** Lays the earth, and over it the cracks and the holes. */
	ground(_brush, { laid, put, room, spent }) {
		let { rows } = laid;
		for (let [row, line] of rows.entries())
			for (let [column, tile] of Array.from(line).entries()) {
				if (tile !== "x") continue;
				let at = cornerOf(column, row);
				put(`soft-${patchTileAt(rows, column, row).id}`, at);
				let index = row * line.length + column;
				if (!spent.includes(index)) {
					let strain = strainOn(laid, index);
					if (strain > 0) put(strain < LATE ? "soft-crack-0" : "soft-crack-1", at);
					continue;
				}
				let middle = middleOf(laid, index);
				let falls = (room.bursts ?? []).some(
					({ lands, time, x, y }) => x === middle.x && y === middle.y && time < lands,
				);
				put(falls ? "soft-crack-1" : "soft-pit", at);
			}
	},
	/** The earth as it begins to give way. */
	hear({ hero, room }, { from, laid, spent, to }) {
		let seconds = (to - from) * 0.99;
		return (room.bursts ?? []).flatMap((burst) => {
			let isOurs = spent.some((tile) => {
				let { x, y } = middleOf(laid, tile);
				return x === burst.x && y === burst.y;
			});
			return isOurs && burst.time < seconds ? [["burrow-cracks", 0.6 * nearness(hero, burst)]] : [];
		});
	},
};
