/**
 * The slimes of the styles after the first five: each one in the color of its place, with the sign of its power. A
 * style takes its own from here when its monsters are made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Figure } from "../../creatures/figure";
import type { Grid } from "../../sprite";

import { ball, flat, limb } from "../../creatures/figure";

import type { Variant, Within } from "./slime";

import { dyed, isFlat, set } from "./variants";

/** A flower with five petals. */
const FLOWER: Grid = [".pp.pp.", "pppqppp", ".pqqqp.", "pppqppp", ".pp.pp."];

/** A drop of poison about to fall. */
const DROP: Grid = [".g.", "ghg", "ggg", ".g."];

/** A shell that curls. */
const SHELL: Grid = ["..pppp.", ".pqppqp", "pqpqpqp", "pqpppqp", ".pqqqp."];

/** Draws two points of the same thing at both sides of the top. */
function drawPair(
	figure: Figure,
	at: Within,
	points: { wide: number; high: number; key: string },
): void {
	for (let side of [-1, 1]) {
		let [x, y] = at(side * 0.5, 0.8);
		figure.draw(
			flat(
				[
					[x - points.wide, y + 3],
					[x + side * 4, y - points.high],
					[x + points.wide, y + 3],
				],
				points.key,
			),
		);
	}
}

/** Draws a dome over the top of a slime, as a cap or a helmet, as wide and tall as it says. */
function drawDome(
	figure: Figure,
	at: Within,
	dome: { wide: number; tall: number; tones: string },
): void {
	let [x, y] = at(0, 0.84);
	figure.draw((px, py) =>
		py > y + 1 ? null : ball(x, y + 1, dome.wide, dome.tall, dome.tones)(px, py),
	);
}

/** The slimes by the style of floors they belong to. */
export const MORE_VARIANTS = {
	forest: {
		palettes: dyed(
			{ a: "#d8a0f8", b: "#9854cc", c: "#542c84", g: "#a0f060", h: "#f0ffc0" },
			{ b: "#5c9ce0" },
		),
		isEmpty: true,
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			set(figure, DROP, at(-0.4, 0.36));
			set(figure, DROP, at(0.12, 0.6));
			set(figure, DROP, at(0.5, 0.3));
		},
	},
	garden: {
		palettes: dyed(
			{ a: "#ffd0e0", b: "#f088b4", c: "#a84880", p: "#fff4ff", q: "#ffcc40" },
			{ b: "#80c8f0" },
		),
		inside: (figure, at) => set(figure, FLOWER, at(0.34, 0.92)),
	},
	marsh: {
		palettes: dyed(
			{ a: "#ffd090", b: "#f09040", c: "#a04c28", p: "#fff0d8", q: "#d04838", r: "#8c2838" },
			{ b: "#70c0a0" },
		),
		inside(figure, at) {
			drawDome(figure, at, { wide: 11, tall: 6, tones: "qqr" });
			for (let across of [-0.5, 0, 0.5]) figure.mark(ball(...at(across, 1.02), 1.5, 1.1, "p"));
		},
	},
	aerie: {
		palettes: dyed(
			{ a: "#e4fcff", b: "#90d4f8", c: "#4c80c0", p: "#ffffff", q: "#b8cce8" },
			{ b: "#f8c070" },
		),
		behind: (figure, at) => {
			for (let side of [-1, 1]) {
				let [x, y] = at(side * 0.84, 0.6);
				figure.draw(
					limb(
						[
							[x, y],
							[x + side * 6, y - 5],
						],
						2.6,
						1,
						"ppq",
					),
					limb(
						[
							[x, y + 3],
							[x + side * 5, y],
						],
						2,
						0.8,
						"pq",
					),
				);
			}
		},
	},
	loom: {
		palettes: dyed(
			{ a: "#fffcf4", b: "#dcd4d0", c: "#8c8094", p: "#ffffff", q: "#a094ac" },
			{ b: "#c0a0e8" },
		),
		isEmpty: true,
		inside(figure, at) {
			for (let [from, to] of [
				[0.2, 0.6],
				[0.44, 0.84],
				[0.7, 0.3],
				[0.5, 0.08],
			] as const)
				figure.mark(
					limb([at(-0.84, from), at(0, (from + to) / 2 - 0.08), at(0.84, to)], 0.7, 0.7, "q"),
				);
		},
	},
	ruins: {
		palettes: dyed({ a: "#b8e4ff", b: "#4c98e8", c: "#2850a0", p: "#f0fcff" }, { b: "#48c89c" }),
		isEmpty: true,
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			for (let [across, up, size] of [
				[-0.44, 0.3, 1.6],
				[0.1, 0.62, 2.2],
				[0.44, 0.3, 1.3],
			] as const)
				figure.mark(
					ball(...at(across, up), size, size, "p"),
					ball(...at(across + 0.04, up - 0.03), size - 0.9, size - 0.9, "b"),
				);
		},
	},
	swamp: {
		palettes: dyed(
			{ a: "#c0c878", b: "#7c8c44", c: "#444c30", p: "#88d068", q: "#3c8048", r: "#f0a0c0" },
			{ b: "#a07040" },
		),
		inside(figure, at) {
			let [x, y] = at(-0.04, 0.96);
			figure.draw(ball(x, y, 8, 2.2, "ppq"));
			figure.mark(ball(x + 3, y - 1, 1.7, 1.3, "r"));
		},
	},
	temple: {
		palettes: dyed(
			{ a: "#b8fff0", b: "#38c8bc", c: "#187080", p: "#fff0d0", q: "#e09070" },
			{ b: "#e87890" },
		),
		isEmpty: true,
		inside(figure, at, moment) {
			if (!isFlat(moment)) set(figure, SHELL, at(0.12, 0.46));
		},
	},
	serpents: {
		palettes: dyed({ a: "#f0f090", b: "#a8c840", c: "#587030", p: "#30503c" }, { b: "#e08850" }),
		isEmpty: true,
		inside(figure, at) {
			for (let across of [-0.6, -0.14, 0.32])
				figure.mark(
					limb([at(across, 0.12), at(across + 0.16, 0.48), at(across + 0.06, 0.8)], 1.3, 0.7, "p"),
				);
		},
	},
	reef: {
		palettes: dyed({ a: "#b4b0ff", b: "#6058d0", c: "#302c80" }, { b: "#c050a8" }),
		isEmpty: true,
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			for (let [across, up] of [
				[-0.44, 0.32],
				[0.02, 0.64],
				[0.46, 0.32],
			] as const)
				figure.mark(
					ball(...at(across, up), 2.5, 2.1, "c"),
					ball(...at(across - 0.05, up + 0.05), 0.8, 0.8, "a"),
				);
		},
	},
	forge: {
		palettes: dyed(
			{ a: "#ffc890", b: "#f05838", c: "#982030", p: "#fff0a0", q: "#ffa830" },
			{ b: "#50a0e0" },
		),
		behind(figure, at, { frame }) {
			for (let [across, high] of [
				[-0.5, 6],
				[0.04, 10],
				[0.52, 6.4],
			] as const) {
				let [x, y] = at(across, 0.86);
				let up = high + ((frame + (across > 0 ? 1 : 0)) % 2) * 1.6;
				figure.draw(
					flat(
						[
							[x - 3, y + 2],
							[x + 0.6, y - up],
							[x + 3, y + 2],
						],
						"q",
					),
				);
				figure.mark(
					flat(
						[
							[x - 1.2, y + 2],
							[x + 0.4, y - up * 0.5],
							[x + 1.4, y + 2],
						],
						"p",
					),
				);
			}
		},
	},
	fortress: {
		palettes: dyed(
			{ a: "#e8a880", b: "#b4603c", c: "#6c3430", p: "#d8dce8", q: "#9094a8", r: "#585c74" },
			{ b: "#6c9c50" },
		),
		inside(figure, at) {
			drawDome(figure, at, { wide: 10, tall: 8, tones: "pqr" });
			let [x, y] = at(0, 0.84);
			figure.mark(
				limb(
					[
						[x - 9, y],
						[x + 9, y],
					],
					0.9,
					0.9,
					"r",
				),
				limb(
					[
						[x, y],
						[x, y - 7],
					],
					1,
					1,
					"p",
				),
			);
			figure.draw(
				flat(
					[
						[x - 1.6, y - 6.4],
						[x, y - 11],
						[x + 1.6, y - 6.4],
					],
					"p",
				),
			);
		},
	},
	rivers: {
		palettes: dyed(
			{ a: "#6c6474", b: "#3c3444", c: "#241c2c", p: "#ffe070", q: "#ff7030" },
			{ b: "#54406c", q: "#60c0ff" },
		),
		isEmpty: true,
		inside(figure, at) {
			for (let line of [
				[at(-0.8, 0.3), at(-0.3, 0.5), at(-0.1, 0.24), at(0.4, 0.4), at(0.8, 0.2)],
				[at(-0.3, 0.5), at(-0.12, 0.86)],
				[at(0.4, 0.4), at(0.36, 0.8)],
			])
				figure.mark(limb(line, 1.2, 1.2, "q"), limb(line, 0.5, 0.5, "p"));
		},
	},
	gate: {
		palettes: dyed(
			{ a: "#ff9890", b: "#c82848", c: "#701838", p: "#fff0d8", q: "#d0b090" },
			{ b: "#8038b0" },
		),
		behind: (figure, at) => drawPair(figure, at, { wide: 2.8, high: 8, key: "p" }),
	},
	bronze: {
		palettes: dyed(
			{ a: "#ffe0a0", b: "#cc8c3c", c: "#7c4c28", p: "#fff4c8", q: "#50a090" },
			{ b: "#a8b0c0" },
		),
		isEmpty: true,
		inside(figure, at) {
			figure.mark(
				limb([at(-0.8, 0.5), at(0.8, 0.5)], 0.6, 0.6, "c"),
				limb([at(0, 0.1), at(0, 0.5)], 0.6, 0.6, "c"),
			);
			for (let [across, up] of [
				[-0.6, 0.62],
				[0, 0.66],
				[0.6, 0.62],
				[-0.6, 0.3],
				[0.6, 0.3],
			] as const)
				figure.mark(ball(...at(across, up), 1, 1, "p"));
			figure.mark(ball(...at(-0.3, 0.22), 1.8, 1, "q"));
		},
	},
	frozen: {
		palettes: dyed(
			{ a: "#ffffff", b: "#d4e8fc", c: "#88a8d8", p: "#a8e0ff", q: "#5c98d8" },
			{ b: "#e8c8f8" },
		),
		behind(figure, at) {
			for (let [across, high] of [
				[-0.44, 5],
				[0, 8],
				[0.42, 5.6],
			] as const) {
				let [x, y] = at(across, 0.9);
				figure.draw(
					flat(
						[
							[x - 2.2, y + 2],
							[x, y - high],
							[x + 2.2, y + 2],
						],
						"p",
					),
				);
			}
		},
	},
	castle: {
		palettes: dyed({ a: "#e87890", b: "#902848", c: "#501838", p: "#f8d068" }, { b: "#385890" }),
		isEmpty: true,
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			let [x, y] = at(0.1, 0.44);
			figure.mark(
				flat(
					[
						[x - 3.4, y],
						[x, y - 4.6],
						[x + 3.4, y],
						[x, y + 4.6],
					],
					"p",
				),
				flat(
					[
						[x - 1.8, y],
						[x, y - 2.6],
						[x + 1.8, y],
						[x, y + 2.6],
					],
					"a",
				),
			);
		},
	},
	crypt: {
		palettes: dyed({ a: "#f4fcff", b: "#4c6484", c: "#a8d0ec" }, { b: "#6c5088" }),
		isEmpty: true,
	},
	mountain: {
		palettes: dyed(
			{ a: "#8c9cf0", b: "#3c4498", c: "#20245c", p: "#fff0c8", q: "#d0a870" },
			{ b: "#983c50" },
		),
		behind(figure, at) {
			let [x, y] = at(0.06, 0.86);
			figure.draw(
				flat(
					[
						[x - 4, y + 3],
						[x + 2, y - 11],
						[x + 4, y + 3],
					],
					"p",
				),
			);
			figure.mark(
				limb(
					[
						[x - 2.6, y - 0.6],
						[x + 3.4, y - 2],
					],
					0.6,
					0.6,
					"q",
				),
			);
		},
	},
	lair: {
		palettes: dyed({ a: "#f0f4fc", b: "#a4acc0", c: "#5c6480" }, { b: "#b08860" }),
		isEmpty: true,
		behind(figure, at) {
			for (let across of [-0.8, -0.5, -0.16, 0.2, 0.52, 0.8]) {
				let [x, y] = at(across, 1 - across * across * 0.6);
				figure.draw(
					flat(
						[
							[x - 2.6, y + 3],
							[x + across * 5, y - 4.4],
							[x + 2.6, y + 3],
						],
						"b",
					),
				);
			}
		},
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			for (let [across, up] of [
				[-0.4, 0.5],
				[0.06, 0.34],
				[0.44, 0.56],
				[0.0, 0.7],
			] as const)
				figure.mark(
					limb([at(across - 0.12, up), at(across, up - 0.1), at(across + 0.12, up)], 0.6, 0.6, "c"),
				);
		},
	},
	abyss: {
		palettes: dyed(
			{ a: "#5c4c80", b: "#1c1430", c: "#100818", p: "#d0a0ff", w: "#a088d0" },
			{ b: "#301430" },
		),
		isEmpty: true,
		inside(figure, at, moment) {
			if (isFlat(moment)) return;
			for (let [across, up, size] of [
				[-0.4, 0.3, 0.8],
				[0.1, 0.5, 1.2],
				[0.5, 0.26, 0.8],
				[0.3, 0.74, 0.7],
				[-0.16, 0.7, 0.6],
			] as const)
				figure.mark(ball(...at(across, up), size, size, "p"));
		},
	},
	dragons: {
		palettes: dyed({ a: "#ffe890", b: "#f07060", c: "#6c3ca0", p: "#58c8b0", q: "#5888e8" }, {}),
		isEmpty: true,
		inside(figure, at) {
			figure.mark(
				limb([at(-0.7, 0.5), at(0, 0.6), at(0.7, 0.46)], 1.6, 1.6, "p"),
				limb([at(-0.76, 0.26), at(0, 0.36), at(0.76, 0.22)], 1.6, 1.6, "q"),
			);
		},
	},
} as const satisfies Readonly<Record<string, Variant>>;
