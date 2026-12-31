/**
 * The statue of Poseidon: a broad old sailor of a god with a pearl in his crown, his beard falling in
 * waves, a trident of gold in his hand and a dolphin that leaps beside him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Grid } from "../sprite";

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { statueOf } from "./statue";

/** The trident, from its three points down to where the shaft begins. */
const TRIDENT: Grid = [
	".....o.....",
	"....ozo....",
	".o..ozo..o.",
	"ozo.oyo.ozo",
	"ozoozyYoozo",
	"oyooozooyYo",
	"oyo.oyo.oYo",
	"ozyoozooyYo",
	".ozyyzyyYo.",
	"..ooyyYoo..",
	"...ozyYo...",
	"....ooo....",
];

/** A dolphin that leaps out of the water, up and to the left. */
const DOLPHIN: Grid = [
	"...oooo........",
	"..obaaaoo.oo...",
	".obaaaaAAoDo...",
	"oaaoaaaaAADo...",
	"occccaaaAAADo..",
	".ooooccaaAADo..",
	".....occaaAADo.",
	"....oAoccaAADo.",
	"....oDo.ocaADo.",
	".....oo.ocaADo.",
	".........ocADo.",
	".........ocADo.",
];

/** The wave it leaps from. */
const WAVE: Grid = [
	"....ooo.......oo..",
	"...occco....oocco.",
	"..occiioo.ooccico.",
	".ocio.oicocciiiio.",
	".ociiiiiiiiiiIIIIo",
	"ociIIIIIiiIIIIIIIo",
];

/** Carves Poseidon. */
function carvePoseidon(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	sketch.fill(35, 10, 3, 37, "o").fill(36, 10, 1, 36, "y").stamp(TRIDENT, 31, 0);
	robe(
		sketch,
		22,
		[
			[33, 8.5],
			[38, 10],
			[46, 12.5],
		],
		6,
	);
	robe(sketch, 22, [
		[19, 7],
		[22, 10.5],
		[27, 10],
		[34, 8],
	]);
	sketch
		.stamp(["DDDD.DDDD", "...DDD...", "....D....", "....D....", ".DDDDDDD.", "....D...."], 18, 26)
		.fill(13, 33, 19, 3, "o")
		.fill(14, 34, 17, 1, "y")
		.fill(14, 34, 8, 1, "z")
		.stamp([".ooo.", "ozyyo", "oyYYo", "oyYYo", ".ooo."], 27, 32);
	limb(sketch, [31, 23, 3.8], [36, 31, 3]);
	limb(sketch, [36, 31, 2.8], [36.5, 25, 2.6]);
	limb(sketch, [13, 23, 3.8], [8.5, 28, 3.2]);
	sketch.stamp(DOLPHIN, 0, 30).stamp(WAVE, 2, 41);
	limb(sketch, [21.5, 14, 4.8], [21.5, 18, 4.4]);
	return engrave(
		sketch.stamp(
			[
				"........oo........",
				".......oico.......",
				"...o...oiIo...o...",
				"..ozo.ooyoo..ozo..",
				"..oyzoozyyoozyYo..",
				"..oyyyzyyyyyyyYo..",
				"..oyyyyyyyyyYYYo..",
				"..oooooooooooooo..",
				"..oDbccbbbaaDDo...",
				".obDcoobbooaDADo..",
				".oaDbbbccbbaDADo..",
				".oaADcbDDDbADaDo..",
				".obDoccbaaabaADDo.",
				".oaDobcbcabbaDaDo.",
				"..oAoDbcbbaaADoDo.",
				"....obDcbaDAo.....",
				".....oDbAaDo......",
				"......obDAo.......",
				".......oDo........",
				"........o.........",
			],
			13,
			3,
		),
		["y...yy...y", "y...yy...y", "yy..yy..yy", ".yyyyyyyy.", "....yy....", "....yy...."],
	);
}

/** The statue of Poseidon. */
export const POSEIDON = statueOf(carvePoseidon());
