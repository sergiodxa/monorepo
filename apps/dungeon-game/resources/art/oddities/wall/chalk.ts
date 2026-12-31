/**
 * Lines by hand, in chalk or in ink, on the rough stone of a wall.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sketch, grain } from "../../sketch";

/** A line by hand, two pixels thick, with gaps where the wall is rough; a long one shakes a little. */
export function scrawl(
	sketch: Sketch,
	[fromX, fromY, toX, toY]: readonly [number, number, number, number],
	{ keys, salt }: { keys: readonly [string, string]; salt: number },
): void {
	let steps = Math.ceil(Math.hypot(toX - fromX, toY - fromY));
	for (let step = 0; step <= steps; step++) {
		let share = steps === 0 ? 0 : step / steps;
		let shake = steps > 20 && grain(step >> 4, salt, 401) < 0.4 ? 1 : 0;
		let isFlat = Math.abs(toX - fromX) > Math.abs(toY - fromY);
		let x = Math.round(fromX + (toX - fromX) * share) + (isFlat ? 0 : shake);
		let y = Math.round(fromY + (toY - fromY) * share) + (isFlat ? shake : 0);
		if (grain(step, salt, 402) < 0.05) continue;
		sketch.fill(x, y, 1, 1, keys[0]);
		if (grain(step, salt, 403) < 0.7) {
			sketch.fill(x + (isFlat ? 0 : 1), y + (isFlat ? 1 : 0), 1, 1, keys[1]);
		}
	}
}

/** A ring by hand. */
export function loop(
	sketch: Sketch,
	[cx, cy, radius]: readonly [number, number, number],
	key: string,
) {
	sketch.each((x, y) => (Math.abs(Math.hypot(x - cx, y - cy) - radius) < 0.6 ? key : null));
}
