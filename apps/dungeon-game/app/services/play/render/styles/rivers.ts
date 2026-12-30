/**
 * The cracks of the Rivers of Lava in a room: the dome that swells before a jet with the circle it will reach, the
 * jet itself, their light and how they sound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Cracks } from "~/app/services/game/styles/rivers/jets";

import { TILE } from "~/app/services/game/floor";
import { crackAt, JET } from "~/app/services/game/styles/rivers/jets";

import type { Sound } from "../../event-sounds";

import { nearness } from "../../event-sounds";
import { drawRim, fillCircle } from "../marks";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

/** The colors of the circle a jet will reach, and the share of its warning from which it is about to come. */
const WARNING = { paint: "#ff9040", late: "#ff5038", from: 0.7 } as const;

/** The detail in a room. */
export const RIVERS_STAGE: StyleStage<Cracks> = {
	sounds: ["rivers-bubble", "rivers-jet"],
	/** Opens the cracks in the floor. */
	ground(_brush, { laid, put }) {
		for (let { x, y } of laid.at) put("vent", { x: x - TILE / 2, y: y - TILE / 2 });
	},
	/** The domes that grow, and the jets. */
	standing(brush, { clock, laid }) {
		return laid.at.flatMap((at, index) => {
			let crack = crackAt(laid, index, clock);
			if (crack.kind === "quiet") return [];
			if (crack.kind === "swelling") {
				let size = 0.45 + crack.share * 0.6;
				return [
					{
						y: at.y - 4,
						draw: () => void drawEffectAt(brush, "rivers/swell", at, { time: clock, size }),
					},
				];
			}
			let time = crack.share * JET.lasts;
			return [{ y: at.y + 2, draw: () => void drawEffectAt(brush, "rivers/jet", at, { time }) }];
		});
	},
	/** The circle a jet will burn, which fills up until it does. */
	signs({ context, warnings }, { clock, laid }) {
		for (let [index, at] of laid.at.entries()) {
			let crack = crackAt(laid, index, clock);
			if (crack.kind !== "swelling") continue;
			context.save();
			let isLate = crack.share > WARNING.from;
			context.fillStyle = warningPaint(warnings, isLate ? WARNING.late : WARNING.paint, isLate);
			context.globalAlpha = 0.14 + crack.share * 0.16;
			fillCircle(context, at, Math.round(JET.radius * crack.share));
			context.globalAlpha = crack.share > WARNING.from ? 1 : 0.7;
			drawRim(context, at, JET.radius, clock * 0.8);
			context.restore();
		}
	},
	/** What is under each crack glows, more as it swells, and a jet lights the room. */
	lights({ clock, laid }) {
		return laid.at.map(({ x, y }, index) => {
			let crack = crackAt(laid, index, clock);
			if (crack.kind === "spitting") return { glow: "fire", x, y: y - 16, size: 0.42 };
			let size = crack.kind === "swelling" ? 0.09 + crack.share * 0.16 : 0.09;
			return { glow: "fire", x, y, size };
		});
	},
	/** A crack is heard as it begins to swell, and again as it spits. */
	hear({ hero }, { from, laid, to }) {
		return laid.at.flatMap((at, index): Sound[] => {
			let [before, now] = [crackAt(laid, index, from), crackAt(laid, index, to)];
			if (now.kind === before.kind || now.kind === "quiet") return [];
			let volume = nearness(hero, at);
			return now.kind === "spitting"
				? [["rivers-jet", 0.6 * volume]]
				: [["rivers-bubble", 0.45 * volume]];
		});
	},
};
