/**
 * What moves in the marsh: its puffballs as they wait, as they swell and once they are empty, and the ladle of brew
 * the Marsh Witch throws.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, flat, limb } from "../../creatures/figure";
import { animate, scatter } from "../../spells/effect";

/** The colors of a puffball and its spores, and of the brew. */
const SPORES: Palette = {
	o: "#1a141c",
	a: "#fff4c0",
	b: "#e8bc64",
	c: "#98684c",
	d: "#fff0d8",
	e: "#b89c88",
	g: "#e0ff70",
	h: "#ffffff",
	k: "#2c3828",
	q: "#a8cc58",
	Q: "#587c40",
	s: "#0a081870",
};

/** The place of a puffball on its drawing, which leaves room for it to swell. */
const PUFF = { width: 32, height: 30, anchor: [16, 23] } as const;

/** The effects of the marsh. */
export const MARSH_EFFECTS: StyleEffects = {
	/** One that waits, breathing slowly. */
	"marsh/puff": animate({ ...PUFF, frames: 4, rate: 3, loops: true }, SPORES, (effect, frame) => {
		let breath = [0, 0.4, 0.7, 0.4][frame]!;
		effect.mark(ball(0, 1, 9, 3, "s"));
		effect.draw(ball(0, 0, 4, 2, "de"));
		effect.draw(ball(0, -5.4 - breath * 0.4, 7.4 + breath * 0.5, 6 + breath * 0.5, "abc"));
		for (let [x, y] of [
			[-3.6, -7],
			[1.4, -4.4],
			[4, -7.4],
			[-2, -3],
		] as const)
			effect.mark(ball(x, y, 1, 0.9, "c"));
		effect.mark(ball(0, -11 - breath, 1.7, 0.8, "k"), ball(0, -11 - breath, 0.9, 0.4, "g"));
	}),
	/** One about to burst: it grows and shakes, and light comes out of its mouth and its cracks. */
	"marsh/puff-swell": animate(
		{ ...PUFF, frames: 6, rate: 16, loops: true },
		SPORES,
		(effect, frame) => {
			let shake = frame % 2 === 0 ? -0.6 : 0.6;
			effect.mark(ball(0, 1, 10, 3.2, "s"));
			effect.draw(ball(shake, -7, 9.6, 8.4, "abc"));
			for (let [x, y] of [
				[-5, -10],
				[2, -6],
				[5.4, -10.6],
				[-3, -4],
			] as const)
				effect.mark(ball(x + shake, y, 1.6, 1.4, "g"), ball(x + shake, y, 0.8, 0.7, "h"));
			effect.mark(ball(shake, -14.6, 3, 1.3, "k"), ball(shake, -14.6, 2.2, 0.9, "g"));
			for (let spark = 0; spark < 3; spark++)
				effect.mark(
					ball(scatter(spark, frame) * 8 - 4, -17 - scatter(spark, frame + 9) * 4, 0.7, 0.7, "g"),
				);
		},
	),
	/** What is left of one until the next trip: a torn skin. */
	"marsh/puff-husk": animate({ ...PUFF, frames: 1, rate: 1, loops: true }, SPORES, (effect) => {
		for (let [x, up] of [
			[-7, 3],
			[-3, 4.4],
			[4, 4],
			[7.4, 2.4],
		] as const)
			effect.draw(
				flat(
					[
						[x * 0.4 - 2, 0],
						[x, -up],
						[x * 0.4 + 2, 0],
					],
					"c",
				),
			);
		effect.draw(ball(0, 0, 5.6, 2, "ck"));
		effect.mark(ball(0, -0.3, 3.6, 1, "k"));
	}),
	/** The brew in the air: a green drop with the bubbles it leaves behind. */
	"marsh/brew": animate(
		{ width: 22, height: 24, anchor: [11, 14], frames: 4, rate: 10, loops: true },
		SPORES,
		(effect, frame) => {
			let wobble = Math.sin((frame / 4) * Math.PI * 2) * 0.7;
			effect.draw(ball(0, -2, 4.8 + wobble, 4.4 - wobble, "gqQ"));
			effect.mark(ball(-1.6, -3.6, 1.2, 1, "h"));
			for (let [index, x] of [-3.4, 0.4, 3.6].entries())
				effect.draw(
					ball(x, -8 - ((index * 2 + frame) % 4) * 1.2, 1.3 - index * 0.2, 1.3 - index * 0.2, "gq"),
				);
			effect.mark(
				limb(
					[
						[3, 0.6],
						[4.6, 3.4],
					],
					0.9,
					0.5,
					"q",
				),
			);
		},
	),
};
