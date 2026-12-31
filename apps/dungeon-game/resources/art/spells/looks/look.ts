/**
 * What a branch of magic says of how it looks, for every place that tells one branch from another.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Branches } from "~/app/services/game/magic/branches/index";

import type { Plate } from "../../bitmap";
import type { Palette } from "../../sprite";
import type { Glow } from "../glows";

/** The look of a branch. */
export interface BranchLook<Id extends keyof Branches> {
	/** The icon of each spell for its slot and the menus. Every one has a shape of its own. */
	icons: Readonly<Record<keyof Branches[Id]["spells"], Plate>>;
	/** The circle under a chant: its colors from the floor to its light, and the star inside. */
	circle: ChantCircle;
	/** What it leaves on what it lights. */
	glow: Glow;
	/** How much further its light reaches than the others', when it does. */
	reach?: number;
	/** The color of the bar of a chant. */
	chant: string;
	/** The light of the marks of aim: pale, so it tells from the floor by brightness. */
	aim: string;
	/** The sign on the cover of its grimoires, six wide and seven high, and the colors of the cover. */
	sign: Bitmap<any, any>;
	cover: Palette;
}

/** How a chant's circle looks. */
export interface ChantCircle {
	palette: Palette;
	floor: string;
	line: string;
	light: string;
	corners: number;
	skip: number;
}
