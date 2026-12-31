/**
 * How energy is drawn in a room: a beam laid piece by piece from the character to where it ends, and the waves of
 * an overflow.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellFall, SpellZone } from "~/app/services/game/magic/field";

import { BEAM, OVERFLOW } from "~/app/services/game/magic/branches/energy/balance";
import { BEAM_PIECE } from "~/resources/art/spells/energy/piece";
import { snap } from "~/resources/art/sprite";

import type { Brush, Standing } from "../scene";

import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { burstAt } from "./drawing";

/** How high over the floor the beam goes, which is as high as the hands that hold it. */
const HANDS = 7;

/** The size of the drawing of an overflow, between its two. */
const WIDE = (OVERFLOW.radius + OVERFLOW.wider) / 2;

/** How much of a stretch shows: whole while it is held, and less and less once it is let go. */
function presence({ length, time }: SpellZone): number {
	return Math.max(0, Math.min(1, (length - time) / (BEAM.fades * 0.7)));
}

/** Draws a stretch of the beam: its pieces cut to its length, and a knot of light at each end. */
function drawStretch(brush: Brush, zone: SpellZone): void {
	let { half, radius, time, x, y } = zone;
	let { context } = brush;
	let isWide = radius > (BEAM.radius + BEAM.wider) / 2;
	let turn = Math.atan2(half.y, half.x);
	let long = Math.hypot(half.x, half.y) * 2;
	let opacity = presence(zone);
	let from = { x: snap(x - half.x), y: snap(y - half.y - HANDS) };
	context.save();
	context.globalAlpha = opacity;
	context.translate(from.x, from.y);
	context.rotate(turn);
	context.beginPath();
	context.rect(0, -radius * 2, long, radius * 4);
	context.clip();
	for (let along = 0; along < long; along += BEAM_PIECE) {
		drawEffectAt(
			brush,
			`energy-beam/${isWide ? "wide" : "area"}`,
			{ x: along, y: 0 },
			{ time, opacity },
		);
	}
	context.restore();
	let play = { time, turn, opacity };
	let to = { x: x + half.x, y: y + half.y - HANDS };
	drawEffectAt(brush, `energy-beam/${isWide ? "wide-start" : "start"}`, from, play);
	drawEffectAt(brush, `energy-beam/${isWide ? "wide-end" : "end"}`, to, play);
}

/** The light of a stretch, which reaches both of its ends and goes out with it. */
function lightOf(zone: SpellZone): { x: number; y: number; size: number } {
	let { half, x, y } = zone;
	return { x, y: y - HANDS, size: (0.55 + Math.hypot(half.x, half.y) / 110) * presence(zone) };
}

/** A stretch of the beam, in front of whoever stands behind its nearest end. */
function beamOf(brush: Brush, zone: SpellZone): Standing[] {
	return [{ y: zone.y + Math.abs(zone.half.y), draw: () => drawStretch(brush, zone) }];
}

/** The light that gathers on the floor for the second wave. */
function surgeOf(brush: Brush, { time, x, y }: SpellFall): Standing[] {
	let draw = () => void drawEffectAt(brush, "overflow/gathering", { x, y }, { time });
	return [{ y: FLOOR, draw }];
}

/** How energy draws what its spells do in a room. */
export const ENERGY_DRAWING: BranchDrawing<"energy"> = {
	zones: { "energy-beam": { draw: beamOf, light: lightOf } },
	falls: { surge: { draw: surgeOf } },
	explosions: {
		overflow: (event) => [
			burstAt((event.radius ?? 0) > WIDE ? "overflow/explosion" : "overflow/impact", event),
		],
	},
	standing: { "overflow/impact": "floor", "overflow/explosion": "floor" },
};
