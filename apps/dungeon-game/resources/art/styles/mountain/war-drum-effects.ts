/**
 * What the war drums of the mountain look like: a barrel of red lacquer on its stand with a skin as wide as a door, still
 * or shaking. Each stands on the point of the floor it takes.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Point } from "../../creatures/figure";
import type { Effect } from "../../spells/effect";
import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate } from "../../spells/effect";

/** Red lacquer, dark wood, brass and stretched skin. */
const LACQUER: Palette = {
	o: "#1c1018",
	a: "#f06048",
	b: "#b42c38",
	c: "#6c1c34",
	s: "#fff0d0",
	S: "#dcb890",
	m: "#b42c38",
	y: "#ffd060",
	Y: "#b07830",
	t: "#8c5c44",
	T: "#583830",
	d: "#0c061060",
};

/** The brass studs around the skin. */
const STUDS = Array.from({ length: 12 }, (_, index): Point => {
	let turn = (index / 12) * Math.PI * 2;
	return [Math.cos(turn) * 12, Math.sin(turn) * 12];
});

/** Draws the drum, with its skin pushed in or out by some units. */
function drawDrum(effect: Effect, bulge: number): void {
	let [x, y] = [bulge * 0.5, -19];
	effect.mark(ball(0, 1, 18, 5, "d"));
	for (let side of [-1, 1])
		effect.draw(
			limb(
				[
					[side * 13, -14],
					[side * 11, 1],
				],
				2.4,
				2.8,
				"tT",
			),
		);
	effect.draw(
		limb(
			[
				[-13, -3],
				[13, -3],
			],
			1.8,
			1.8,
			"tT",
		),
	);
	effect.draw(ball(x, y, 15, 15, "abc"));
	effect.mark(ball(x, y, 12.6, 12.6, "c"), ball(x, y, 10.8 + bulge, 10.8 + bulge, "sS"));
	for (let [across, down] of STUDS) effect.mark(ball(x + across, y + down, 1.2, 1.2, "y"));
	for (let turn of [0, 1, 2]) {
		let angle = (turn / 3) * Math.PI * 2 - Math.PI / 2;
		let [far, down] = [Math.cos(angle) * 3.6, Math.sin(angle) * 3.6];
		effect.mark(ball(x + far, y + down, 2.6, 2.6, "m"));
		effect.mark(
			flat(
				[
					[x + far * 1.4, y + down * 1.4],
					[x + Math.cos(angle + 0.9) * 8, y + Math.sin(angle + 0.9) * 8],
					[x + Math.cos(angle + 0.45) * 6.4, y + Math.sin(angle + 0.45) * 6.4],
				],
				"m",
			),
		);
	}
}

/** The effects. */
export const WAR_DRUM_EFFECTS: StyleEffects = {
	"mountain/drum": animate(
		{ width: 40, height: 46, anchor: [20, 38], frames: 1, rate: 1, loops: true },
		LACQUER,
		(effect) => drawDrum(effect, 0),
	),
	/** The skin shakes in and out after a blow. */
	"mountain/drum-shakes": animate(
		{ width: 40, height: 46, anchor: [20, 38], frames: 4, rate: 20, loops: true },
		LACQUER,
		(effect, frame) => drawDrum(effect, [1.4, 0, -1.6, 0][frame]!),
	),
};
