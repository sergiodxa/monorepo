/**
 * The signs of the places that came later, on boards like the ones of the trades.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Grid } from "../../sprite";
import type { Family } from "../../tileset";

import { Sketch } from "../../sketch";
import { familyOf } from "../../tileset";
import { TOWN_PALETTE } from "../palette";

import { BED } from "./sign/bed";
import { COIN } from "./sign/coin";
import { COW } from "./sign/cow";
import { POT } from "./sign/pot";
import { SCISSORS } from "./sign/scissors";
import { UP_ARROW } from "./sign/up-arrow";

/** What each new sign shows, on a board like the ones of the town. */
export const EMBLEMS = {
	bank: COIN,
	inn: BED,
	kitchen: POT,
	barber: SCISSORS,
	ranch: COW,
	lift: UP_ARROW,
} as const satisfies Record<string, Bitmap>;

/** A place with a sign of its own. */
export type ServiceSign = keyof typeof EMBLEMS;

/** A board that hangs from an iron arm, with an emblem on it. */
export function drawSign(emblem: Bitmap): Grid {
	return new Sketch()
		.fill(3, 2, 26, 3, "0")
		.fill(4, 3, 24, 1, "7")
		.fill(8, 5, 1, 4, "0")
		.fill(23, 5, 1, 4, "0")
		.fill(5, 8, 22, 19, "0")
		.fill(6, 9, 20, 17, "E")
		.fill(7, 10, 18, 15, "B")
		.fill(7, 10, 18, 1, "A")
		.stamp(emblem, 11, 13)
		.tile();
}

/** The sign of each place, by its name. */
export const SERVICE_SIGNS: Family = familyOf(
	Object.fromEntries(Object.entries(EMBLEMS).map(([name, emblem]) => [name, drawSign(emblem)])),
	TOWN_PALETTE,
);
