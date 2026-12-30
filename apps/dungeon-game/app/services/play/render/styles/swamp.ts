/**
 * The bubbles of the Swamp in a room, from the hole they come out of to the cloud they burst into, and what its monsters
 * do around their bodies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vents } from "~/app/services/game/styles/swamp/bubbles";

import { bubbleAt, BUBBLES, burstOf, isTrembling } from "~/app/services/game/styles/swamp/bubbles";
import { TAIL } from "~/app/services/game/styles/swamp/lizardman";

import type { Sound } from "../../event-sounds";

import { nearness } from "../../event-sounds";
import { castShadow } from "../brush";
import { drawRim } from "../marks";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

/** How high over the floor a bubble floats, how small it comes out, and the seconds it takes to grow. */
const FLOAT = { high: 12, least: 0.25, grows: 0.9 } as const;

/** The seconds the cloud of a burst is seen for, and the color of the rim that says how far it will reach. */
const CLOUD = { lasts: 0.45, paint: "#c8f070" } as const;

/** The detail in a room. */
export const SWAMP_STAGE: StyleStage<Vents> = {
	sounds: ["swamp-bubble", "swamp-burst"],
	/** The holes of the mud. */
	ground(brush, { clock, laid }) {
		for (let at of laid.things) drawEffectAt(brush, "swamp/vent", at, { time: clock });
	},
	/** The bubbles in the air, and the clouds of the ones that have just burst. */
	standing(brush, { clock, laid }) {
		return Array.from(laid.things.keys()).flatMap((index) => {
			let burst = burstOf(laid, index, clock);
			if (burst !== null && burst.since < CLOUD.lasts)
				return [
					{
						y: burst.y + 4,
						draw: () => void drawEffectAt(brush, "swamp/burst", burst, { time: burst.since }),
					},
				];
			let bubble = bubbleAt(laid, index, clock);
			if (bubble === null) return [];
			let size = FLOAT.least + (1 - FLOAT.least) * Math.min(1, bubble.age / FLOAT.grows);
			let high = FLOAT.high * size + Math.sin(clock * 2.4 + index) * 1.5;
			let name = isTrembling(bubble) ? "swamp/bubble-late" : "swamp/bubble";
			let draw = () => {
				castShadow(brush, bubble.x, bubble.y, 0.6 * size);
				drawEffectAt(brush, name, { x: bubble.x, y: bubble.y - high }, { time: clock, size });
			};
			return [{ y: bubble.y, draw }];
		});
	},
	/** How far each one about to burst will reach. */
	signs({ context, warnings }, { clock, laid }) {
		context.save();
		context.fillStyle = warningPaint(warnings, CLOUD.paint);
		for (let index of laid.things.keys()) {
			let bubble = bubbleAt(laid, index, clock);
			if (bubble === null || !isTrembling(bubble)) continue;
			context.globalAlpha = 0.5 + 0.5 * (1 - bubble.left / BUBBLES.trembles);
			drawRim(context, bubble, BUBBLES.radius, clock);
		}
		context.restore();
	},
	/** The tail of a lizardman as it goes around, and the shell a kappa rolls in. */
	over(brush, { time }, { action, species, x, y }) {
		if (species === "lizardman" && action.kind === "act" && action.move === TAIL.move) {
			let turn = Math.atan2(action.aim.y, action.aim.x);
			drawEffectAt(brush, "swamp/tail", { x, y: y - 6 }, { time: action.time, turn });
		}
		if (species === "kappa" && action.kind === "charge")
			drawEffectAt(brush, "swamp/kappa-shell", { x, y }, { time });
	},
	/** The bubbles as they come out and as they burst. */
	hear({ hero }, { from, laid, to }) {
		return laid.things.flatMap((vent, index): Sound[] => {
			let [before, after] = [bubbleAt(laid, index, from), bubbleAt(laid, index, to)];
			if (before === null && after !== null) return [["swamp-bubble", 0.45 * nearness(hero, vent)]];
			if (before === null || after !== null) return [];
			return [["swamp-burst", 0.7 * nearness(hero, before)]];
		});
	},
};
