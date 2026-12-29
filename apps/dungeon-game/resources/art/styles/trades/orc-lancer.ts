/**
 * The Orc with a spear: a stout guard of the mine under a crest of boar bristles, with a shaft as thick as a railing. It
 * draws it back level with both hands before it runs it out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Moment } from "../../creatures/creature";
import type { Point } from "../../creatures/figure";
import type { OrcBuild } from "../fortress/orc-body";
import type { StyleCreature } from "../look";

import { coatsOf } from "../../creatures/creature";
import { choose, Figure, flat, limb, reach } from "../../creatures/figure";
import {
	drawOrcBody,
	drawOrcArm,
	drawOrcHead,
	drawOrcNape,
	ORC_COLORS,
	ORC_FEET,
	ORC_FRAME,
} from "../fortress/orc-body";

import type { Hold } from "./skeleton-lancer";

import { drawSpear, holdOf } from "./skeleton-lancer";

/** How far from its middle each shoulder is. */
const SHOULDER = 7;

/** How far each side of the drawing lets the shaft go before its hand. */
const FARTHEST: Readonly<Record<Moment["view"], number>> = { down: 12, side: 17, up: 13 };

/** The band of leather around its brow, and the crest that stands over it from front to back. */
function drawCrest(figure: Figure, [x, y]: Point, moment: Moment): void {
	let { isTired, thrust, view } = moment;
	let isSide = view === "side";
	let up = choose(0, [isTired, -1.4], [thrust !== 0, 1]);
	drawOrcHead(figure, [x, y], moment);
	if (isSide) {
		let hair: ReadonlyArray<Point> = [
			[x + 6, y - 3],
			[x + 6.4, y - 8 - up],
			[x + 3.4, y - 7.4],
			[x + 2, y - 10.4 - up],
			[x - 0.6, y - 8.4],
			[x - 3, y - 10.6 - up],
			[x - 4.6, y - 7.4],
			[x - 8, y - 8 - up],
			[x - 7.4, y - 4.4],
			[x - 10, y - 2.6],
			[x - 6, y],
		];
		figure.draw(flat(hair, "h"));
		figure.mark(
			limb(
				[
					[x + 4.6, y - 4],
					[x + 4.8, y - 6],
				],
				0.7,
				0.6,
				"k",
			),
			limb(
				[
					[x + 0.6, y - 5.4],
					[x + 1, y - 8 - up],
				],
				0.7,
				0.6,
				"k",
			),
			limb(
				[
					[x - 3.4, y - 5],
					[x - 3.2, y - 8 - up],
				],
				0.7,
				0.6,
				"k",
			),
		);
	} else {
		let low = view === "up" ? 1.4 : -3;
		let spikes: ReadonlyArray<Point> = [
			[-2, low],
			[-5.4, -4.6],
			[-6.8, -9.6 - up],
			[-3.6, -7],
			[-2.4, -13 - up],
			[0, -7.6],
			[2.4, -13 - up],
			[3.6, -7],
			[6.8, -9.6 - up],
			[5.4, -4.6],
			[2, low],
		];
		figure.draw(
			flat(
				spikes.map(([across, down]): Point => [x + across, y + down]),
				"h",
			),
		);
		for (let across of [-2.2, 2.2])
			figure.mark(
				limb(
					[
						[x + across * 0.8, y - 4.6],
						[x + across, y - 9.6],
					],
					0.7,
					0.6,
					"k",
				),
			);
	}
	let low = view === "up" ? -0.6 : -3.4;
	figure.draw(
		limb(
			[
				[x - 6, y + low],
				[x, y + low + (view === "up" ? 0.8 : -0.5)],
				[x + 6, y + low],
			],
			1.2,
			1.2,
			"kK",
		),
	);
	if (view !== "up")
		figure.draw(
			limb(
				[
					[x + (isSide ? 3.4 : -1), y + low - 0.6],
					[x + (isSide ? 4.6 : 1), y + low - 0.6],
				],
				1.5,
				1.5,
				"lm",
			),
		);
	drawOrcNape(figure, [x, y + 1], moment);
}

/** Its hold of the spear: the one every lancer has, wider for its shoulders and farther back along a heavier shaft. */
function heavyHoldOf(moment: Moment): Hold {
	let hold = holdOf(moment);
	let { isTired, thrust, view } = moment;
	let isLevel = thrust !== 0 && !moment.isHurt;
	let front = hold.front * 1.15;
	let shift = isLevel ? Math.max(0, front - FARTHEST[view]) : 0;
	return {
		...hold,
		at: [hold.at[0] * 1.2, hold.at[1] * 1.15],
		front: front - shift - (isTired ? 1 : 0),
		back: hold.back * 1.15 + shift * (view === "side" ? 1 : 0.3),
	};
}

/** Both arms for a hold, each from its own shoulder; from behind the second hand stays before the body. */
function buildOf(hold: Hold, moment: Moment): OrcBuild {
	let { step, thrust, view } = moment;
	let isSide = view === "side";
	let isUp = view === "up";
	let turn = isUp ? 1 : -1;
	let wide = isSide ? 0 : SHOULDER;
	let along = hold.second === null ? null : reach(hold.at, hold.angle, hold.second * 1.1);
	let isHidden = isUp && thrust <= 0;
	let loose: Point = isSide ? [-1.4 - step * 2, 6.4] : [-turn * 2.6, 6.6];
	return {
		strike: { at: [hold.at[0] - turn * wide, hold.at[1]], angle: hold.angle },
		other: {
			at: along === null || isHidden ? loose : [along[0] + turn * wide, along[1]],
			angle: hold.angle,
		},
		layer: choose<OrcBuild["layer"]>(
			"over",
			[isUp && thrust > 0, "under"],
			[view === "down" && hold.second !== null, "between"],
		),
		head: drawCrest,
		held: (figure, hand) => {
			drawSpear(figure, hand, hold, { shaft: 1.4, blade: 1.15 }, moment);
			if (!isSide || hold.second === null) return;
			let shoulder: Point = [hand[0] - hold.at[0] + 2, hand[1] - hold.at[1] + 1];
			drawOrcArm(figure, shoulder, reach(hand, hold.angle, hold.second * 1.1), -1, true);
		},
	};
}

/** The Orc with a spear. */
export const ORC_LANCER: StyleCreature = {
	head: 33,
	drawing: {
		...ORC_FRAME,
		feet: ORC_FEET,
		shadow: 1.3,
		rest: "side",
		draw: (moment) =>
			drawOrcBody(
				new Figure(ORC_FRAME.width, ORC_FRAME.height),
				buildOf(heavyHoldOf(moment), moment),
				moment,
			),
		palettes: coatsOf({
			...ORC_COLORS,
			d: "#c090d0",
			e: "#74508c",
			f: "#432c5c",
			r: "#e04848",
			R: "#982c40",
		}),
	},
};
