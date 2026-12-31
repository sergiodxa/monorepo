/**
 * The statue of Poseidon: a broad old sailor of a god with a pearl in his crown, his beard falling in
 * waves, a trident of gold in his hand and a dolphin that leaps beside him.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { CHEST } from "./poseidon/chest";
import { CLASP } from "./poseidon/clasp";
import { DOLPHIN } from "./poseidon/dolphin";
import { HEAD } from "./poseidon/head";
import { SIGN } from "./poseidon/sign";
import { TRIDENT } from "./poseidon/trident";
import { WAVE } from "./poseidon/wave";
import { statueOf } from "./statue";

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
		.stamp(CHEST, 18, 26)
		.fill(13, 33, 19, 3, "o")
		.fill(14, 34, 17, 1, "y")
		.fill(14, 34, 8, 1, "z")
		.stamp(CLASP, 27, 32);
	limb(sketch, [31, 23, 3.8], [36, 31, 3]);
	limb(sketch, [36, 31, 2.8], [36.5, 25, 2.6]);
	limb(sketch, [13, 23, 3.8], [8.5, 28, 3.2]);
	sketch.stamp(DOLPHIN, 0, 30).stamp(WAVE, 2, 41);
	limb(sketch, [21.5, 14, 4.8], [21.5, 18, 4.4]);
	return engrave(sketch.stamp(HEAD, 13, 3), SIGN);
}

/** The statue of Poseidon. */
export const POSEIDON = statueOf(carvePoseidon());
