/**
 * A storm of snow that turns inside of a circle. One of the animations of the magic of ice.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Shape } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ICE, animate, around, patch, scatter } from "../effect";

import { flake } from "./flake";

/** A storm of snow that turns inside of a circle. A third of a turn brings it back to its first frame. */
export function blizzardOf(radius: number): Animation {
	let size = radius * 2 + 8;
	let frames = 6;
	return animate(
		{
			width: size,
			height: size + 12,
			anchor: [size / 2, size / 2 + 12],
			frames,
			rate: 12,
			loops: true,
		},
		ICE,
		(effect, frame) => {
			let spin = frame / frames / 3;
			effect.mark(patch(radius, "D", "d"));
			let gusts = [0, 1, 2].flatMap((arm) =>
				[0.94, 0.74, 0.52, 0.3].map((share, index): Shape => (x, y) => {
					let distance = Math.hypot(x, y) / radius;
					let turn = Math.atan2(y, x) / (Math.PI * 2) - spin - arm / 3 - index * 0.13;
					let along = (((turn % 1) + 1) % 1) / 0.24;
					if (along > 1) return null;
					let off = Math.abs(distance - share + along * 0.05) * radius;
					if (off > 1.9 * Math.sin(along * Math.PI) * (0.4 + along * 0.6)) return null;
					return along > 0.55 ? "w" : "i";
				}),
			);
			effect.mark(...gusts);
			let count = Math.round(radius * 0.36);
			for (let index = 0; index < count; index++) {
				for (let arm of [0, 1, 2]) {
					let turn = spin + (arm + scatter(index, 11)) / 3;
					let [x, y] = around(turn, radius * Math.sqrt(0.04 + scatter(index, 12) * 0.86));
					let high = scatter(index, 13) * 10;
					effect.mark(...flake([x, y - high], 0.4 + scatter(index, 14) * 1.5));
				}
			}
		},
	);
}
