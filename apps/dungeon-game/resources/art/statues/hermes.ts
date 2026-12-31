/**
 * The statue of Hermes at home and on the altars, seen from the front: light on his bare legs, one of them already
 * off the ground, with wings on his cap and heels and his staff.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { carveBase, engrave, limb, robe, SIZE } from "../carving";
import { Sketch } from "../sketch";

import { FACE } from "./face";
import { HAT } from "./hermes/hat";
import { PURSE } from "./hermes/purse";
import { SIGN } from "./hermes/sign";
import { SNAKES } from "./hermes/snakes";
import { WING } from "./hermes/wing";
import { statueOf } from "./statue";

/** Carves Hermes. */
function carveHermes(): Sketch {
	let sketch = carveBase(new Sketch(SIZE.height, SIZE.width));
	let mirrored = WING.flipX();
	limb(sketch, [24.5, 34, 3.4], [29, 39, 2.8]);
	limb(sketch, [29, 39, 2.6], [32.5, 34.5, 2.2]);
	sketch.stamp(mirrored, 33, 29);
	limb(sketch, [19, 34, 3.4], [18.5, 40, 2.9]);
	limb(sketch, [18.5, 40, 2.7], [18, 45.5, 2.4]);
	sketch.fill(15, 43, 7, 1, "y").stamp(WING, 7, 38);
	robe(
		sketch,
		21.5,
		[
			[19, 5],
			[21, 7.5],
			[29, 5.5],
			[31, 6],
			[36, 9],
		],
		4,
	);
	sketch.fill(16, 29, 12, 2, "Y").fill(16, 29, 12, 1, "z");
	for (let step = 0; step < 9; step++)
		sketch.fill(15 + step, 20 + step, 3, 1, step % 3 === 0 ? "D" : "A");
	limb(sketch, [28.5, 22, 2.7], [35, 24.5, 2.3]);
	limb(sketch, [35, 24.5, 2.2], [38.5, 20, 2]);
	sketch.stamp(PURSE, 35, 13);
	limb(sketch, [14.5, 22, 2.7], [9.5, 26, 2.3]);
	sketch.fill(7, 11, 3, 29, "o").fill(8, 11, 1, 28, "y").stamp(SNAKES, 3, 9);
	limb(sketch, [9.5, 26, 2.2], [8.5, 25, 2.2]);
	limb(sketch, [21.5, 13, 4.8], [21.5, 14, 4.4]);
	sketch.stamp(FACE, 18, 12);
	sketch.stamp(HAT, 16, 6);
	sketch.stamp(WING, 10, 3).stamp(mirrored, 26, 3);
	return engrave(sketch, SIGN);
}

/** The statue of Hermes. */
export const HERMES = statueOf(carveHermes());
