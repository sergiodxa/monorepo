/**
 * How water is drawn in a room: floor that bubbles before a column leaves it, and the swells of a wave, each seen
 * from the side it goes to.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellFall, SpellZone } from "~/app/services/game/magic/field";

import { GEYSER } from "~/app/services/game/magic/branches/water/balance";

import type { Brush, Standing } from "../scene";

import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { burstAt, playOf } from "./drawing";

/** The radius from which a geyser is drawn with its larger size. */
const WIDE = (GEYSER.radius + GEYSER.wider) / 2;

/** The seconds a swell takes to rise. */
const SWELLS = 0.18;

/** The side of a wave that shows, by the way it goes: a slanted one shows its profile. */
function sideOf({ current }: SpellZone): "down" | "left" | "right" | "up" {
	let { x, y } = current?.velocity ?? { x: 0, y: 1 };
	if (Math.abs(x) > Math.abs(y) * 0.9) return x > 0 ? "right" : "left";
	return y > 0 ? "down" : "up";
}

/** A swell, which grows as it starts; one of a wave that has yet to leave shows nothing. */
function swellOf(brush: Brush, zone: SpellZone): Standing[] {
	let { time, x, y } = zone;
	if (time < 0) return [];
	let play = { ...playOf(zone), size: Math.min(1, 0.45 + (time / SWELLS) * 0.55) };
	let draw = () => void drawEffectAt(brush, `tidal-wave/${sideOf(zone)}`, { x, y }, play);
	return [{ y: y + 6, draw }];
}

/** The floor that bubbles where a column is about to burst. */
function warningOf(brush: Brush, { radius, time, x, y }: SpellFall): Standing[] {
	let name = radius > WIDE ? "geyser/wide-sign" : "geyser/sign";
	return [{ y: FLOOR, draw: () => void drawEffectAt(brush, name, { x, y }, { time }) }];
}

/** How water draws what its spells do in a room. */
export const WATER_DRAWING: BranchDrawing<"water"> = {
	zones: {
		swell: { draw: swellOf, light: ({ time, x, y }) => ({ x, y, size: time < 0 ? 0 : 0.3 }) },
	},
	falls: { geyser: { draw: warningOf, light: ({ x, y }) => ({ x, y, size: 0.35 }) } },
	explosions: {
		geyser: (event) => [
			burstAt((event.radius ?? 0) > WIDE ? "geyser/wide" : "geyser/impact", event),
		],
	},
	standing: { "geyser/impact": "standing", "geyser/wide": "standing" },
};
