/**
 * Feathers that turn around a door as the messenger comes out of it, or that fall where it was. One of the
 * animations of the magic of portals.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Animation } from "../effect";

import { ball } from "../../creatures/figure";
import { animate, around, patch, scatter } from "../effect";

import type { Side } from "./side";

import { PORTAL } from "./colors";
import { drawDoor } from "./draw-door";
import { feather } from "./feather";

export const BLUE: Side = { light: "b", shade: "B", glow: "g" };

/** Feathers that turn around a door as the messenger comes out of it, or that fall where it was. */
export function feathers({
	count,
	high,
	out,
	isDoor,
}: {
	count: number;
	high: number;
	out: number;
	isDoor: boolean;
}): Animation {
	return animate(
		{ width: 70, height: 66, anchor: [35, 52], frames: 10, rate: 13, loops: false },
		PORTAL,
		(effect, frame) => {
			let share = frame / 9;
			effect.mark(patch(15 * (1 - share * 0.5), "D", "D"));
			let open = Math.sin(Math.min(1, share * 1.15) * Math.PI);
			if (isDoor && open > 0.1) drawDoor(effect, share, open, BLUE);
			for (let one = 0; one < count; one++) {
				let turn = one / count + share * 0.55;
				let [x, y] = around(turn, 8 + share * out, 0.5);
				let up = high * scatter(one, 81) * (1 - share * 0.85) + 3;
				let sway = Math.sin((share * 2 + scatter(one, 82)) * Math.PI * 2);
				let long = 8 * (1.1 - share * 0.55);
				let foot: Point = [x + sway * 3, y - up];
				if (share < 0.85) effect.draw(...feather(foot, 0.6 + sway * 0.12, long));
				else effect.mark(ball(foot[0], foot[1], 1.2, 1.2, "h"));
			}
		},
	);
}
