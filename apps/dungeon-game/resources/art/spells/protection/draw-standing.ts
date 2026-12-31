/**
 * A shield of the wall on its foot, raised by a share of its height. Shared by the animations of the magic of
 * protection.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";

import { ball } from "../../creatures/figure";
import { animate } from "../effect";

import type { Bronze } from "./bronze";

import { aspis } from "./aspis";

/** The bronze of a shield that stands, and the light of one that is not there. */
const SOLID: Bronze = { rim: "yYB", face: "YBB", sign: "y", pupil: "K" };

/** A shield of the wall on its foot, raised by a share of its height. */
export function drawStanding(
	effect: Parameters<Parameters<typeof animate>[2]>[0],
	up: number,
): void {
	let lift = (1 - up) * 16;
	let { body, marks } = aspis([0, -11 + lift], 9.6, 1, SOLID);
	let cut =
		(shape: Shape): Shape =>
		(x, y) =>
			y > 1 ? null : shape(x, y);
	effect.mark(ball(0, 0.5, 9.5, 3, "G"));
	effect.draw(...body.map(cut));
	effect.mark(...marks.map(cut));
}
