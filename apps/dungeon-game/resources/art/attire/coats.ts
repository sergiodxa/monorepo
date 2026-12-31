/**
 * How what goes on the body is drawn: the front of a coat, a robe or a breastplate, its side and what hangs behind it,
 * from which every view of the character wearing it is made.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Bitmap } from "@sdxc/pixel-art/bitmap";

import type { View } from "../hero/part";
import type { Palette } from "../sprite";

import type { BodyAttire, Tones } from "./attire";

import { TALL, tall, wornOf } from "./attire";
import { without } from "./crown";

/** The first row of the tall frame a breastplate covers, which leaves its shoulders room to rise beside the chin. */
const SHOULDERS = 20;

/** What a breastplate is drawn from: from the shoulders to the thighs, as wide as the tall frame. */
export interface CoatShape {
	/** The tones of the sleeves. */
	tones: Tones;
	colors: Palette;
	front: Bitmap<any, any>;
	/** From the side, facing right. */
	side: Bitmap<any, any>;
	/** What the front has and the back does not, each color with the one that takes its place. */
	gems?: Readonly<Record<string, string>>;
	/** From behind, when it is more than the front without its gems. */
	back?: Bitmap<any, any>;
	/** What hangs or opens behind the body, from the same first row. */
	behind?: Readonly<Partial<Record<View, Bitmap<any, any>>>>;
}

/** A layer of a breastplate with its outline, open at the thighs so the legs come out of it. */
function coatLayer(drawing: Bitmap<any, any>): Bitmap<any, any> {
	let end = SHOULDERS + drawing.height;
	return tall(drawing, 0, SHOULDERS)
		.outline("o")
		.rect(0, end, TALL.width, TALL.height - end, null);
}

/** What a breastplate looks like on the body from every side. */
export function coatOf({ back, behind, front, gems = {}, side, tones }: CoatShape): BodyAttire {
	let open = Object.entries(behind ?? {}).map(([view, drawing]) => [view, coatLayer(drawing)]);
	return {
		tones,
		front: wornOf({
			down: coatLayer(front),
			side: coatLayer(side),
			up: coatLayer(back ?? without(front, gems)),
		}),
		...(behind === undefined ? {} : { behind: wornOf(Object.fromEntries(open)) }),
	};
}
