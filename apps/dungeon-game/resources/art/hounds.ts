/**
 * The dogs that go with some of the companions: a sheepdog, and the bones of one that never left. Each stands,
 * walks in two steps and leaps, seen from the side, from the front and from behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { View } from "./hero";
import type { Grid, Palette } from "./sprite";

/** What a dog is doing. */
export type HoundPose = "stand" | "step" | "stride" | "leap";

/** Every drawing of a dog. */
export type HoundFrames = Readonly<Record<View, Readonly<Record<HoundPose, Grid>>>>;

/** How a dog is drawn. */
export interface HoundDrawing {
	frames: HoundFrames;
	palette: Palette;
}

/** The drawings of a dog, from what is over its legs and each way its legs go. */
function framesOf(body: Readonly<Record<View, Grid>>, legs: Record<View, Grid[]>): HoundFrames {
	let views = (["down", "side", "up"] as const).map((view) => {
		let [stand, step, stride, leap] = legs[view].map((below) => [...body[view], ...below]);
		return [view, { stand, step, stride, leap }];
	});
	return Object.fromEntries(views) as HoundFrames;
}

/** The legs of the sheepdog: together, one way, the other, and stretched in a leap. */
const LEGS: Record<View, Grid[]> = {
	side: [
		["..obbo.....obbo.....", "..owo......owo......", "..ooo......ooo......"],
		[".obbo.......obbo....", ".owo.........owo....", ".ooo.........ooo...."],
		["...obbo...obbo......", "....owo..owo........", "....ooo..ooo........"],
		["obbo.........obbbo..", "owo...........oowwo.", "oo..............ooo."],
	],
	down: [
		[".obo..obo.", ".owo..owo.", ".ooo..ooo."],
		[".obo..obo.", ".owo..ooo.", ".ooo......"],
		[".obo..obo.", ".ooo..owo.", "......ooo."],
		["obo....obo", "owo....owo", "ooo....ooo"],
	],
	up: [
		[".obo..obo.", ".owo..owo.", ".ooo..ooo."],
		[".obo..obo.", ".owo..ooo.", ".ooo......"],
		[".obo..obo.", ".ooo..owo.", "......ooo."],
		["obo....obo", "owo....owo", "ooo....ooo"],
	],
};

/** A sheepdog: black and white, with one ear that falls and a tail held high. */
export const SHEEPDOG: HoundDrawing = {
	frames: framesOf(
		{
			side: [
				".............oo.....",
				".oo.........obboo...",
				"owwo........obbbbo..",
				"obbo.......obbwebbo.",
				".obbo......obbwwwwno",
				"..obbooooooobwwwwoo.",
				"..obbblbbbblbwwwo...",
				"..obbbbbbbbbbwwwo...",
				"..obbbbbbbbbwwwo....",
				"..obboowwwooobbo....",
			],
			down: [
				".oo....oo.",
				"obbooooobo",
				"obbbwwbbbo",
				"obebwwbebo",
				".obwwwwbo.",
				".owwnnwwo.",
				"..owwwwo..",
				".obwwwwbo.",
				".obwwwwbo.",
				".obbwwbbo.",
			],
			up: [
				".oo....oo.",
				"obbooooobo",
				"obbbbbbbbo",
				".obbblbbo.",
				"..obwwbo..",
				".obbwwbbo.",
				".oblbbbbo.",
				".obbbbbbo.",
				".obbowobo.",
				".obbowobo.",
			],
		},
		LEGS,
	),
	palette: {
		o: "#1c1822",
		b: "#4c4860",
		l: "#7c7898",
		w: "#f4ecdc",
		e: "#f8c858",
		n: "#201820",
	},
};

/** The bones of a dog that still wags its tail, with a cold light where its eyes were. */
export const BONE_HOUND: HoundDrawing = {
	frames: framesOf(
		{
			side: [
				".............oo.....",
				"oo..........obboo...",
				"obo.........obbbbo..",
				".obo.......obbgebbo.",
				"..obo......obbbbbbno",
				"...obooooooobobobo..",
				"..obbwbwbwbwboooo...",
				"..obbobobobobo......",
				"..owbobobobobo......",
				"..obboo.o.o.obbo....",
			],
			down: [
				".oo....oo.",
				"obbooooobo",
				"obbbbbbbbo",
				"obegbbgebo",
				".obbbbbbo.",
				".obwnnwbo.",
				"..obwwbo..",
				".oboboobo.",
				".owobbowo.",
				".oboboobo.",
			],
			up: [
				".oo....oo.",
				"obbooooobo",
				"obbbbbbbbo",
				".obbbbbbo.",
				"..oobboo..",
				".oboboobo.",
				".owobbowo.",
				".oboboobo.",
				".owobbowo.",
				".obbowobo.",
			],
		},
		LEGS,
	),
	palette: {
		o: "#28222c",
		b: "#e4dcc4",
		w: "#b0a488",
		e: "#a0fff0",
		g: "#38c0b0",
		n: "#28222c",
	},
};
