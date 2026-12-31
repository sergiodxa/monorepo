/**
 * What the dogs share: their poses, the sides they are seen from and the legs they run on.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Bitmap } from "@sdxc/pixel-art/bitmap";
import { Sprite } from "@sdxc/pixel-art/sprite";

import type { View } from "../hero";
import type { Grid, Palette } from "../sprite";

/** What a dog is doing. */
export type HoundPose = "stand" | "step" | "stride" | "leap";

/** Every drawing of a dog, with its poses from each side. */
export type Hound = Readonly<Record<View, Sprite<HoundPose>>>;

/** The legs: together, one way, the other, and stretched in a leap. */
const LEGS: Readonly<Record<View, Readonly<Record<HoundPose, Grid>>>> = {
	side: {
		stand: ["..obbo.....obbo.....", "..owo......owo......", "..ooo......ooo......"],
		step: [".obbo.......obbo....", ".owo.........owo....", ".ooo.........ooo...."],
		stride: ["...obbo...obbo......", "....owo..owo........", "....ooo..ooo........"],
		leap: ["obbo.........obbbo..", "owo...........oowwo.", "oo..............ooo."],
	},
	down: {
		stand: [".obo..obo.", ".owo..owo.", ".ooo..ooo."],
		step: [".obo..obo.", ".owo..ooo.", ".ooo......"],
		stride: [".obo..obo.", ".ooo..owo.", "......ooo."],
		leap: ["obo....obo", "owo....owo", "ooo....ooo"],
	},
	up: {
		stand: [".obo..obo.", ".owo..owo.", ".ooo..ooo."],
		step: [".obo..obo.", ".owo..ooo.", ".ooo......"],
		stride: [".obo..obo.", ".ooo..owo.", "......ooo."],
		leap: ["obo....obo", "owo....owo", "ooo....ooo"],
	},
};

/** A dog in its colors, from what is over its legs at each side. */
export function hound(palette: Palette, body: Readonly<Record<View, Grid>>): Hound {
	let palettes = { default: palette };
	let sideOf = (view: View): Sprite<HoundPose> => {
		let pose = (name: HoundPose) =>
			Bitmap.parse([...body[view], ...LEGS[view][name]], { palettes });
		return new Sprite({
			frames: {
				stand: pose("stand"),
				step: pose("step"),
				stride: pose("stride"),
				leap: pose("leap"),
			},
		});
	};
	return { down: sideOf("down"), side: sideOf("side"), up: sideOf("up") };
}
