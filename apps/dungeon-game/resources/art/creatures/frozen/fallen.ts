/**
 * The adventurer who never came back. Part of the creatures of the frozen castle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Biped } from "../biped";
import type { CreatureDrawing, Moment } from "../creature";
import type { Point } from "../figure";

import { drawBiped } from "../biped";
import { coatsOf } from "../creature";
import { Figure, ball, choose, curve, flat, limb, pixels, reach } from "../figure";
import { drawHead, drawRoundShield, drawSip, drawSword, personAt } from "../human";

import { ICE } from "./ice";

const FALLEN: Biped = {
	...personAt([24, 36]),
	style: "swing",
	head: (figure, [x, y], moment) => {
		drawHead(figure, [x, y], moment, "cropped");
		figure.draw(
			ball(x, y - 4, 7.6, 4, "nmM"),
			flat(
				[
					[x - 8, y - 3],
					[x + 8, y - 3],
					[x + 8, y - 1],
					[x - 8, y - 1],
				],
				"m",
			),
		);
		for (let side of moment.view === "side" ? [-1] : [-1, 1]) {
			let at = moment.view === "side" ? x : x + side * 7;
			figure.draw(
				limb(
					curve([
						[at, y - 3],
						[at + side * 4, y - 5],
						[at + side * 4, y - 9],
					]),
					1.6,
					0.5,
					"gG",
				),
			);
		}
		figure.draw(
			limb(
				[
					[x - 4, y - 7],
					[x - 5, y - 11],
				],
				1.5,
				0.4,
				"ij",
			),
			limb(
				[
					[x + 1, y - 8],
					[x + 1, y - 13],
				],
				1.7,
				0.4,
				"ij",
			),
		);
	},
	clothes: (figure, [x, y], { view }) => {
		figure.mark(
			limb(
				[
					[x - 4, y + 2],
					[x + 4, y + 2],
				],
				0.7,
				0.7,
				"K",
			),
		);
		if (view !== "up")
			figure.mark(pixels(["i.", "ii", "j."], x + 1, y - 3), pixels(["i", "j"], x - 3, y));
		figure.draw(
			limb(
				[
					[x - 4, y - 4],
					[x - 6, y - 7],
				],
				1.6,
				0.4,
				"ij",
			),
		);
	},
	held: (figure, hand, angle) => drawSword(figure, hand, angle, 14, "iij", "gG"),
	other: (figure, hand, _angle, { isBare, pose, view }) => {
		if (view === "up" || isBare) return;
		let isUp = pose === "guard";
		let lean = choose<Point>(
			[1, -1],
			[view === "side", [isUp ? 7 : 2, isUp ? -4 : -1]],
			[isUp, [-5, -3]],
		);
		let [x, y]: Point = [hand[0] + lean[0], hand[1] + lean[1]];
		drawRoundShield(figure, [x, y], isUp ? "down" : view, "dee");
		figure.mark(
			limb(
				[
					[x - 1, y - 5],
					[x + 1, y - 2],
					[x, y + 2],
				],
				0.5,
				0.5,
				"o",
			),
		);
	},
};

/** The same one with nothing in the hand, which has a bottle to lift. */
const DRINKING: Biped = { ...FALLEN, held: () => {} };

/** Draws the adventurer curled up in a roll, a quarter of a turn in each frame. */
function drawRoll({ frame, isBare, view }: Moment): Figure {
	let figure = new Figure(50, 46);
	let [x, y]: Point = [24, 27];
	let turn = view === "up" ? -frame * 90 : frame * 90;
	let at = (angle: number, far: number): Point => {
		let [px, py] = reach([x, y], angle + turn, far);
		return view === "side" ? [px, py] : [x + (px - x) * 0.35, py];
	};
	figure.draw(
		ball(...at(180, 4), 5.6, 5, "ef"),
		ball(x, y, 7.4, 7.4, "abc"),
		ball(...at(120, 6), 2.6, 2.2, "kK"),
	);
	if (!isBare) figure.draw(ball(...at(255, 5), 4.4, 4.4, "dee"));
	figure.head([x, y], () => {
		figure.draw(ball(...at(0, 4.4), 6.4, 5.4, "nmM"));
		for (let side of [-1, 1])
			figure.draw(limb([at(side * 40, 8), at(side * 28, 13)], 1.5, 0.5, "gG"));
	});
	figure.mark(
		limb(
			[
				[x - 13, 35],
				[x - 17, 35],
			],
			0.6,
			0.4,
			"i",
		),
		limb(
			[
				[x + 12, 36],
				[x + 15, 36],
			],
			0.6,
			0.4,
			"i",
		),
	);
	return figure;
}

/** Draws the adventurer in a moment. */
function drawFallen(moment: Moment): Figure {
	if (moment.pose === "roll") return drawRoll(moment);
	let isDrinking = moment.pose === "drink";
	let figure = drawBiped(new Figure(50, 46), isDrinking ? DRINKING : FALLEN, moment);
	if (isDrinking) {
		let y = 21 + moment.sink;
		let isSide = moment.view === "side";
		drawSip(figure, [isSide ? 24 : 29, y + 5], [isSide ? 30 : 25, y - 1], moment);
	}
	return figure;
}

/** The adventurer who never came back. */
export const fallen: CreatureDrawing = {
	width: 50,
	height: 46,
	feet: [24, 36],
	shadow: 1,
	rest: "side",
	extras: ["roll", "drink", "guard"],
	draw: drawFallen,
	palettes: coatsOf(
		{
			...ICE,
			t: "#d8f4ff",
			v: "#58709c",
			V: "#384468",
			u: "#e84858",
			T: "#a87848",
			a: "#90a8c8",
			b: "#58709c",
			c: "#384468",
			d: "#c05860",
			e: "#803048",
			f: "#482038",
			g: "#f0e0b0",
			G: "#a88858",
			h: "#c0d0e0",
			l: "#f0f8ff",
			H: "#7888a8",
			k: "#806050",
			K: "#4c3838",
			m: "#8898b8",
			M: "#4c5878",
			n: "#d8e8f8",
			s: "#b8d0e8",
			S: "#7898c0",
			x: "#40e8ff",
			y: "#f0e0b0",
		},
		{ strong: { x: "#ff4b4b" } },
	),
};
