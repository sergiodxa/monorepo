/**
 * What moves in the Rivers of Lava: a crack that swells, the jet that comes out of it, and what the back of a snake
 * does to the lava it swims under.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { ball, limb } from "../../creatures/figure";
import { animate, scatter } from "../../spells/effect";

/** The colors of lava from its heart to its crust. */
const MOLTEN: Palette = {
	o: "#3c1018",
	w: "#fffbd8",
	y: "#ffd850",
	r: "#ff7c2c",
	R: "#c83820",
	k: "#4c1c20",
};

/** The tongues of a jet, those behind first: how far each leans to a side and how high it reaches. */
const TONGUES = [
	[-24, 25],
	[25, 28],
	[-13, 40],
	[15, 36],
	[3, 48],
] as const;

/** The effects of the style. */
export const RIVERS_EFFECTS: StyleEffects = {
	/** A dome of lava pushing its crust up, with bubbles that break on it. */
	"rivers/swell": animate(
		{ width: 32, height: 24, anchor: [16, 16], frames: 4, rate: 9, loops: true },
		MOLTEN,
		(effect, frame) => {
			let tall = 6 + (frame % 2);
			effect.draw(ball(0, -1, 11, tall, "rRk"));
			effect.mark(ball(0, -1.6, 7.4, tall - 2.4, "yr"));
			for (let bubble = 0; bubble < 3; bubble++) {
				let across = scatter(bubble, 31) * 14 - 7;
				let size = 1.2 + ((bubble + frame) % 4) * 0.6;
				effect.mark(
					ball(across, -3 - scatter(bubble, 32) * 2, size, size, bubble === 0 ? "w" : "y"),
				);
			}
		},
	),
	/** The jet: it bursts out as a fountain of tongues that part and fall to both sides, and sinks into drops. */
	"rivers/jet": animate(
		{ width: 64, height: 66, anchor: [32, 54], frames: 7, rate: 10, loops: false },
		MOLTEN,
		(effect, frame) => {
			let force = [0.6, 0.95, 1, 0.96, 0.8, 0.45, 0.15][frame]!;
			let open = 0.5 + frame * 0.12;
			effect.draw(ball(0, 0, 15, 5, "rRk"));
			for (let [index, [lean, tall]] of TONGUES.entries()) {
				let up = tall * force * (0.9 + ((index + frame) % 3) * 0.08);
				let out = lean * open;
				let tongue = [
					[lean * 0.2, 0],
					[out * 0.45, -up * 0.6],
					[out * 0.8, -up],
					[out * 1.1, -up * (1.02 - Math.abs(lean) * 0.012)],
				] as const;
				effect.draw(limb(tongue, 5, 0.6, "r"));
				effect.mark(limb(tongue.slice(0, 3), 3, 0.4, "y"));
				if (frame < 5) effect.mark(limb(tongue.slice(0, 2), 1.4, 0.4, "w"));
			}
			for (let drop = 0; drop < 14; drop++) {
				let side = drop % 2 === 0 ? 1 : -1;
				let far = 5 + (frame + 1) * (1.4 + scatter(drop, 33) * 2.2);
				let rise = 16 + scatter(drop, 34) * 26 - frame * frame * (0.5 + scatter(drop, 35));
				if (rise < -3 || far > 28) continue;
				effect.draw(ball(side * far, -rise, 1.4, 1.6, drop % 3 === 0 ? "y" : "r"));
			}
		},
	),
	/** Rings over the lava, and the spines of a back that shows and sinks. */
	"rivers/ripple": animate(
		{ width: 36, height: 22, anchor: [18, 13], frames: 6, rate: 6, loops: true },
		MOLTEN,
		(effect, frame) => {
			let grown = 6 + frame * 1.6;
			for (let dot = 0; dot < 22; dot++) {
				let angle = (dot / 22) * Math.PI * 2;
				if ((dot + frame) % 5 === 0) continue;
				effect.mark(
					ball(
						Math.cos(angle) * grown,
						Math.sin(angle) * grown * 0.42,
						0.9,
						0.7,
						frame > 3 ? "R" : "y",
					),
				);
			}
			let up = Math.sin((frame / 6) * Math.PI) * 3;
			for (let [index, x] of [-5, 0, 5].entries())
				effect.draw(
					limb(
						[
							[x - 1.6, 1],
							[x + 0.4, -2 - up + Math.abs(index - 1)],
						],
						1.9,
						0.5,
						"k",
					),
				);
		},
	),
};
