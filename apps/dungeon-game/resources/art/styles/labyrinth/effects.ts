/**
 * What the Labyrinth leaves on its floor: the print of a hoof in the eight ways it can point, the statue anybody can
 * hide among, and the eyes that open in some of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Animation } from "../../spells/effect";
import type { Grid, Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat } from "../../creatures/figure";
import { animate } from "../../spells/effect";

import { drawStatue, STONE } from "./gargoyle";

/** The colors of a print: the edge pressed in the floor, and the light that is left in it. */
const PRINT: Palette = { o: "#1e2434", a: "#ffb85c", b: "#e07838" };

/** The two halves of a hoof that points up, with the marks its heel leaves behind, turned by some eighths of a turn. */
function drawPrint(turn: number): Animation {
	let angle = (turn * Math.PI) / 4;
	let at = (x: number, y: number): readonly [number, number] => [
		x * Math.cos(angle) - y * Math.sin(angle),
		x * Math.sin(angle) + y * Math.cos(angle),
	];
	return animate(
		{ width: 18, height: 18, anchor: [9, 9], frames: 1, rate: 1, loops: true },
		PRINT,
		(effect) => {
			for (let side of [-1, 1])
				effect.mark(
					flat(
						[
							at(side * 0.8, -5),
							at(side * 2, -4.4),
							at(side * 3.6, -0.4),
							at(side * 3.2, 2.2),
							at(side * 0.9, 2.4),
						],
						side < 0 ? "a" : "b",
					),
					ball(...at(side * 2.4, 5.2), 1, 1, "b"),
				);
		},
	);
}

/** Writes every key of a grid as four, so a drawing of a creature takes its size among the effects. */
function doubled(grid: Grid): Grid {
	return grid.flatMap((row) => {
		let wide = Array.from(row, (key) => key + key).join("");
		return [wide, wide];
	});
}

/** The effects of the labyrinth. */
export const LABYRINTH_EFFECTS: StyleEffects = {
	...Object.fromEntries(
		Array.from({ length: 8 }, (_, turn) => [`labyrinth/print-${turn}`, drawPrint(turn)]),
	),
	/** A statue on its plinth, by the middle of its base. */
	"labyrinth/statue": {
		width: 80,
		height: 66,
		anchor: [40, 52],
		frames: 1,
		rate: 1,
		loops: true,
		draw: () => ({ detail: 2, grid: doubled(drawStatue().grid()), palette: STONE }),
	},
	/** The eyes of the one that is no statue, which open now and then. */
	"labyrinth/eyes": animate(
		{ width: 20, height: 12, anchor: [10, 6], frames: 24, rate: 10, loops: true },
		{ o: "#5c1420", a: "#ff5030", w: "#ffd880" },
		(effect, frame) => {
			let open = [0, 4, 5, 6].includes(frame) ? 0.4 : 1;
			if (frame > 17) return;
			for (let side of [-1, 1])
				effect.mark(ball(side * 2.8, 0, 1.7, open, "a"), ball(side * 2.4, 0, 0.7, open * 0.7, "w"));
		},
	),
};
