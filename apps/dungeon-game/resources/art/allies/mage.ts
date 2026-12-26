/**
 * The mage: a skeleton with a hood and a robe down to the floor, who carries a staff.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import type { AllyLook } from "./look";

import { ALLY_PALETTE } from "./bones";

/** A skull inside a hood, over a robe down to the floor. */
const ROBE: Grid = [
	"......oooo......",
	"....oottttoo....",
	"...ottttttTTo...",
	"..otttttttTTTo..",
	"..ottoooooooTTo.",
	".ottobbbbbboTTo.",
	".ottooobbooooTo.",
	".ottoeobboeooTo.",
	".ottooobbooooTo.",
	"..ottobbbbBoTo..",
	"..otttobobTTTo..",
	"...otttoooTTo...",
	"...ottttttTTo...",
	"..ottttttttTTo..",
	"..otottttttToTo.",
	".otTottttttToTTo",
	".obbottttttToBBo",
	"..ooottttttTooo.",
	"...ottttttttTo..",
	"...otttttttTTo..",
	"...otttttttTTo..",
	"..ottttttttTTTo.",
	"..otttttttTTTTo.",
	"..ooooooooooooo.",
];

/** The walk of the mage, whose robe hides its feet and swings to each side. */
function gliding(robe: Grid): Grid[] {
	let low = [".".repeat(16), ...robe.slice(0, 22)];
	let hems = ["...ooooooooooooo", ".ooooooooooooo.."];
	return [robe, [...low, hems[0]!], robe, [...low, hems[1]!]];
}

/** How the mage looks. */
export const MAGE_LOOK = {
	light: "#f0b8ff",
	face: {
		palette: ALLY_PALETTE,
		grid: ["..oooo..", ".ottTTo.", "ottttTTo", "otooooTo", "oteooeTo", "otobboTo", "ottttTTo"],
	},
	walk: { palette: ALLY_PALETTE, frames: gliding(ROBE) },
	held: {
		staff: {
			palette: ALLY_PALETTE,
			grid: [
				".ooo.",
				"obbBo",
				"oeoeo",
				"obbBo",
				".obo.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".oho.",
				".ooo.",
			],
		},
	},
} as const satisfies AllyLook;
