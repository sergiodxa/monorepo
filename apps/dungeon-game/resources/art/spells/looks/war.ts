/**
 * How war looks where a branch is told from the others: the icons of its spells, the circle of its chants and
 * the cover of its grimoires.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../../sprite";

import { wide } from "../glows";
import { WAR } from "../war";

import type { BranchLook } from "./look";

const CRY: Grid = [
	"................",
	"..........oo....",
	".........oryo...",
	"..ooo...o.oryo..",
	".osssoo.ro.oryo.",
	"osssssmo.ro.oryo",
	"osKssKso.oro.oro",
	"osssssso..ro.oro",
	"ossoooo...ro.oro",
	"osoKKKo...ro.oro",
	"ossoooo..oro.oro",
	"osssssmo.ro.oryo",
	".osssmo.ro.oryo.",
	"..oooo..o.oryo..",
	".........oryo...",
	"..........oo....",
];

const BANNER: Grid = [
	".......os.......",
	"......osmo......",
	"..oooooYBooooo..",
	".oyyyyyyyyyyyyo.",
	"..orrrrrrRRRRo..",
	"..orryrrrRyRRo..",
	"..orryyrryyRRo..",
	"..orrryyyyRRRo..",
	"..orrrryyRRRRo..",
	"..orrryyyyRRRo..",
	"..orryyrryyRRo..",
	"..orryrrrRyRRo..",
	"..orrrobBoRRRo..",
	"..orro.bBo.oRo..",
	"..oo..obBo..oo..",
	"......obBo......",
];

const TERROR: Grid = [
	"oo............oo",
	"oRo..........oRo",
	"oRRo.oooooo.oRRo",
	".oRRorrrrrRoRRo.",
	"..orrrrrrrrRRo..",
	".orrrrrrrrrrRRo.",
	".oyyrrrrrrRyyRo.",
	".oyyyyrrRyyyyRo.",
	".orKyyrrRyyKRRo.",
	".orrryrrRyRRRRo.",
	"..orrrrrrRRRRo..",
	"..oKsKKsKKsKKo..",
	"..oRKKKKKKKKRo..",
	"...oRKsKKsKRo...",
	"....oRRRRRRo....",
	".....oooooo.....",
];

const BEARER: Grid = [
	"..........os....",
	".........osmo...",
	"......oooooooooo",
	"..ooo.oyyyybyyyo",
	".obbbooryrrBRyRo",
	"obbbbBorrybByRRo",
	"obyyyyorrrybRRRo",
	"obsssmorrybByRRo",
	"osKsKmoryrrBRyRo",
	"osssmmorrobBoRRo",
	".ossmo.oo.bBo.oo",
	".orRRoooosbo....",
	"orrRRRRRosmo....",
	"orryRRooobBo....",
	"oRryRRo.obBo....",
	".ooooo..obBo....",
];

/** The look of war. */
export const WAR_LOOK: BranchLook<"war"> = {
	icons: {
		"battle-cry": { grid: CRY, palette: WAR },
		banner: { grid: BANNER, palette: WAR },
		terror: { grid: TERROR, palette: WAR },
		"standard-bearer": { grid: BEARER, palette: WAR },
	},
	circle: { palette: WAR, floor: "D", line: "R", light: "y", corners: 4, skip: 1 },
	glow: wide("#ff6858", 0.6),
	chant: "#ff8070",
	aim: "#ffc8c0",
	sign: [".xxxx.", ".yyyy.", ".yzzy.", ".yyyy.", ".y..y.", "..xx..", "..xx.."],
	cover: { c: "#8c2034", C: "#5c1428", D: "#380c1c", x: "#ffd870", y: "#f8b0a0", z: "#8c2034" },
};
