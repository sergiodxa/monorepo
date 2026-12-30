/**
 * The war drums of the mountain in a room: the drum as it stands or shakes, and the ring its beat sends over the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drums } from "~/app/services/game/styles/mountain/war-drum";

import { beatsOf, DRUMS, ringOf } from "~/app/services/game/styles/mountain/war-drum";

import type { Sound } from "../../event-sounds";

import { nearness } from "../../event-sounds";
import { drawRim, drawRing } from "../marks";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

/** The colors of the ring, and of the line it will stop at. */
const PAINT = "#ffb868";

/** The seconds a drum goes on shaking for after it was struck. */
const SHAKES = DRUMS.shakes + 0.5;

/** The detail in a room. */
export const MOUNTAIN_STAGE: StyleStage<Drums> = {
	sounds: ["mountain-drum-tap", "mountain-drum"],
	standing(brush, { clock, laid }) {
		return laid.things.map((drum, index) => {
			let since = beatsOf(laid).get(index)?.since ?? Infinity;
			let name = since < SHAKES ? "mountain/drum-shakes" : "mountain/drum";
			return { y: drum.y, draw: () => void drawEffectAt(brush, name, drum, { time: clock }) };
		});
	},
	/** How far the beat will reach, from the blow on, and the ring as it runs. */
	signs({ context, warnings }, { clock, laid }) {
		for (let [index, drum] of laid.things.entries()) {
			let beat = beatsOf(laid).get(index);
			if (beat === undefined || beat.since > DRUMS.shakes + DRUMS.runs) continue;
			context.save();
			context.fillStyle = warningPaint(warnings, PAINT);
			context.globalAlpha = 0.7;
			drawRim(context, drum, DRUMS.radius, clock * 0.8);
			let ring = ringOf(beat);
			if (ring !== null) drawRing(context, drum, ring);
			context.restore();
		}
	},
	/** The tap on the skin, and the beat as it leaves. */
	hear({ hero }, { from, laid, to }) {
		let seconds = to - from;
		return Array.from(beatsOf(laid)).flatMap(([index, { since }]): Sound[] => {
			let volume = nearness(hero, laid.things[index]!);
			if (since < seconds * 0.99) return [["mountain-drum-tap", 0.6 * volume]];
			let past = since - DRUMS.shakes;
			return past >= 0 && past < seconds * 0.99 ? [["mountain-drum", 0.9 * volume]] : [];
		});
	},
};
