/**
 * The icon of the grimoires of every branch of magic: one book, with the colors and the sign of each.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { SpellElement } from "~/app/services/game/magic/spells";

import { SPELL_ELEMENTS } from "~/app/services/game/magic/spells";

import type { Plate } from "../bitmap";

import { rowsOf } from "../bitmap";
import { EDGE } from "../icon-lines";
import { BRANCH_LOOKS } from "../spells/looks/index";

import { stamped } from "./cover";

/** The letters of a sign, which are the names of its colors. */
const SIGN = { x: "x", y: "y", z: "z" } as const;

/** The outline, the gold of the corners and the pages, the same in every book. */
const BOUND = { o: EDGE, g: "#f0c048", w: "#f8f0dc", d: "#c8b898" };

/** The cover of a book never got: only its shape. */
const UNKNOWN = {
	...Object.fromEntries(Array.from("cCDgwdxyz", (key) => [key, "#1c2150"])),
	o: "#262c66",
};

/** Draws the grimoire of a branch. Its shape alone is in `unknown`, for a book never got. */
function grimoire(element: SpellElement): Plate {
	let { cover, sign } = BRANCH_LOOKS[element];
	let palettes = { default: { ...BOUND, ...cover }, unknown: UNKNOWN };
	return { bitmap: Bitmap.parse(stamped(rowsOf(sign, SIGN)), { palettes }) };
}

/** The icon of the grimoires of each branch. */
export const GRIMOIRES = Object.fromEntries(
	SPELL_ELEMENTS.map((element) => [`grimoire-${element}`, grimoire(element)]),
) as Readonly<Record<`grimoire-${SpellElement}`, Plate>>;
