/**
 * A cloud that turns slowly over a place, thin enough to see who is inside, with venom that glows in it. One
 * of the animations of the magic of darkness.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { DARKNESS, animate, around, patch, scatter } from "../effect";

/** A cloud that turns slowly over a place, thin enough to see who is inside, with venom that glows in it. */
export function cloud(radius: number): Animation {
	let size = radius * 2 + 12;
	let frames = 8;
	return animate(
		{
			width: size,
			height: size + 6,
			anchor: [size / 2, size / 2 + 6],
			frames,
			rate: 6,
			loops: true,
		},
		DARKNESS,
		(effect, frame) => {
			let time = frame / frames;
			effect.mark(patch(radius, "D", "d"));
			let lobes = Array.from({ length: 13 }, (_, index) => {
				let far = radius * Math.sqrt((index + 0.4) / 13) * 0.68;
				let [x, y] = around(index * 0.382, far);
				let sway = Math.sin((time + scatter(index, 63)) * Math.PI * 2);
				let wide = radius * (0.28 + scatter(index, 64) * 0.12);
				return { x: x + sway * 2.4, y: y - 2 + sway * 0.8, wide };
			});
			effect.mark(
				...lobes.map(({ wide, x, y }) => ball(x, y, wide, wide * 0.62, "G")),
				...lobes.map(({ wide, x, y }) =>
					ball(x - wide * 0.1, y - wide * 0.16, wide * 0.8, wide * 0.4, "g"),
				),
				...lobes
					.filter((_, index) => index % 2 === 0)
					.map(({ wide, x, y }) =>
						ball(x - wide * 0.1, y - wide * 0.34, wide * 0.55, wide * 0.09, "h"),
					),
			);
			for (let index = 0; index < 9; index++) {
				let life = (time + scatter(index, 65)) % 1;
				let [x, y] = around(index * 0.31, radius * (0.2 + scatter(index, 66) * 0.65));
				let grown = Math.sin(life * Math.PI) * 1.3;
				if (grown > 0.5) effect.mark(ball(x, y - life * 7, grown, grown, "n"));
			}
		},
	);
}
