/**
 * The chandeliers of the castle in a room as they hang, swing, come down and lie broken, with the light of the ones that
 * are still up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Chandeliers } from "~/app/services/game/styles/castle/chandeliers";

import {
	CHANDELIERS,
	chandelierState,
	looseIn,
} from "~/app/services/game/styles/castle/chandeliers";
import { HUNG } from "~/resources/art/styles/castle/chandelier-effects/draw-hung";

import type { Sound } from "../../event-sounds";

import { nearness } from "../../event-sounds";
import { drawRim, fillCircle, FLOOR } from "../marks";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

/** The light of one that hangs, as a share of that of a fire. */
const SHINE = 0.6;

/** What is drawn over everybody in the room: anything that far below the last row of tiles. */
const OVERHEAD = 1000;

/** The seconds the pieces fly for once it has landed. */
const FLIES = 0.36;

/** The detail in a room. */
export const CASTLE_STAGE: StyleStage<Chandeliers> = {
	sounds: ["castle-creak", "castle-crash"],
	/** The shade under each one that hangs, and what is left of the others. */
	standing(brush, { clock, laid, spent }) {
		return laid.things.flatMap((thing, index) => {
			let state = chandelierState(laid, spent, index);
			let since = looseIn(laid).get(index) ?? Infinity;
			let landed = since - CHANDELIERS.creaks - CHANDELIERS.falls;
			let time = clock + index * 0.3;
			if (state === "broken") {
				let draw = () => {
					void drawEffectAt(brush, "castle/chandelier-broken", thing, { time });
					if (landed < FLIES)
						void drawEffectAt(brush, "castle/chandelier-breaks", thing, { time: landed });
				};
				return [{ y: FLOOR + 1, draw }];
			}
			let share = state === "falling" ? (since - CHANDELIERS.creaks) / CHANDELIERS.falls : 0;
			let name = state === "creaking" ? "castle/chandelier-creaks" : "castle/chandelier";
			let at = { x: thing.x, y: thing.y + HUNG * share * share };
			return [
				{
					y: FLOOR,
					draw: () => void drawEffectAt(brush, "castle/chandelier-shade", thing, { time }),
				},
				{ y: OVERHEAD, draw: () => void drawEffectAt(brush, name, at, { time }) },
			];
		});
	},
	/** The circle a loose one is about to land on, which fills up until it does. */
	signs({ context, warnings }, { clock, laid, spent }) {
		for (let [index, thing] of laid.things.entries()) {
			let state = chandelierState(laid, spent, index);
			if (state !== "creaking" && state !== "falling") continue;
			let since = looseIn(laid).get(index) ?? 0;
			let share = Math.min(1, since / (CHANDELIERS.creaks + CHANDELIERS.falls));
			context.save();
			context.fillStyle = warningPaint(warnings, "#ffb040", share > 0.7);
			context.globalAlpha = 0.16 + share * 0.16;
			fillCircle(context, thing, Math.round(CHANDELIERS.radius * share));
			context.globalAlpha = 0.9;
			drawRim(context, thing, CHANDELIERS.radius, clock * 0.8);
			context.restore();
		}
	},
	/** The candles of the ones that hang. */
	lights({ laid, spent }) {
		return laid.things.flatMap(({ x, y }, index) =>
			chandelierState(laid, spent, index) === "broken" ? [] : [{ glow: "fire", x, y, size: SHINE }],
		);
	},
	/** The chain as it begins to give way, and the crash. */
	hear({ hero }, { from, laid, to }) {
		let seconds = to - from;
		let crash = CHANDELIERS.creaks + CHANDELIERS.falls;
		return Array.from(looseIn(laid)).flatMap(([index, since]): Sound[] => {
			let volume = nearness(hero, laid.things[index]!);
			if (since < seconds * 0.99) return [["castle-creak", 0.7 * volume]];
			let past = since - crash;
			return past >= 0 && past < seconds * 0.99 ? [["castle-crash", 0.8 * volume]] : [];
		});
	},
};
