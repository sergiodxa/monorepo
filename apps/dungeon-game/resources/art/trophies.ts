/**
 * What the trophies of the bosses look like, worn, held and in the menus. Each has a shape and colors of
 * its own whatever it is made of, so whoever earned one is told apart at a glance.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { Plate } from "./bitmap";
import type { Grid } from "./sprite";
import type { WornTrophy } from "./trophies/colors";

import { rowsOf } from "./bitmap";
import { platesOf } from "./plates";
import { HORNS as HORN_VIEWS, KEYS as HORN_KEYS } from "./trophies/horns";
import { APPLE_ICON } from "./trophies/icons/apple";
import { ASTERION_ICON } from "./trophies/icons/asterion";
import { ETNA_ICON } from "./trophies/icons/etna";
import { GLEIPNIR_ICON } from "./trophies/icons/gleipnir";
import { HIDE_ICON } from "./trophies/icons/hide";
import { LERNA_ICON } from "./trophies/icons/lerna";
import { MANTLE_ICON } from "./trophies/icons/mantle";
import { NAIL_ICON } from "./trophies/icons/nail";
import { ROOT_ICON } from "./trophies/icons/root";
import { SCALE_ICON } from "./trophies/icons/scale";
import { SLOUGH_ICON } from "./trophies/icons/slough";
import { LERNA } from "./trophies/lerna";
import { KEYS as MANTLE_KEYS, MANTLE as MANTLE_VIEWS } from "./trophies/mantle";
import { NAIL } from "./trophies/nail";

export type { WornTrophy } from "./trophies/colors";

export { IVORY, TROPHY_TONES } from "./trophies/colors";

/** The trophies held by a handle. */
export type HeldTrophy = "lerna" | "nail";

/** The rows of the horns the character is put together from, and the first row each view covers. */
export const HORNS: Readonly<Record<"down" | "side" | "up", readonly [row: number, grid: Grid]>> = {
	down: [0, rowsOf(HORN_VIEWS.frame("down"), HORN_KEYS)],
	side: [0, rowsOf(HORN_VIEWS.frame("side"), HORN_KEYS)],
	up: [0, rowsOf(HORN_VIEWS.frame("up"), HORN_KEYS)],
};

/** The rows of the mantle the character is put together from. */
export const MANTLE: Readonly<Record<"down" | "side" | "up", Grid>> = {
	down: rowsOf(MANTLE_VIEWS.frame("down"), MANTLE_KEYS),
	side: rowsOf(MANTLE_VIEWS.frame("side"), MANTLE_KEYS),
	up: rowsOf(MANTLE_VIEWS.frame("up"), MANTLE_KEYS),
};

/** The trophies that are held, point up, by the same grip as any weapon of their kind. */
export const HELD_TROPHIES: Readonly<Record<HeldTrophy, Bitmap<any, any>>> = {
	lerna: LERNA,
	nail: NAIL,
};

/** The trophies with an icon of their own. The ones that look like any other of their kind in use have only that. */
type TrophyIcon = WornTrophy | HeldTrophy | "scale" | "etna" | "hide" | "slough" | "root" | "apple";

/** The icon of each trophy, the one that hangs from the neck too. */
export const TROPHY_ICONS: Readonly<Record<TrophyIcon, Plate>> = platesOf({
	scale: SCALE_ICON,
	etna: ETNA_ICON,
	hide: HIDE_ICON,
	slough: SLOUGH_ICON,
	root: ROOT_ICON,
	apple: APPLE_ICON,
	asterion: ASTERION_ICON,
	mantle: MANTLE_ICON,
	gleipnir: GLEIPNIR_ICON,
	lerna: LERNA_ICON,
	nail: NAIL_ICON,
});
