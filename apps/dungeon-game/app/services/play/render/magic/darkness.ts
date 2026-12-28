/**
 * How darkness is drawn in a room: a mist, and an eclipse with its sun and the gloom it leaves over
 * everything.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellZone } from "~/app/services/game/magic/field";
import type { Vector } from "~/app/services/game/types";

import { sizeOf, TILE } from "~/app/services/game/floor";
import { MIST } from "~/app/services/game/magic/branches/darkness/balance";

import type { Brush, Scene, Standing } from "../scene";

import { gloomOf } from "../gloom";
import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { areaOf, burstAt, FADES, playOf } from "./drawing";

/** The dark an eclipse leaves over a room, how far its sun is up the room from where it was cast, and its light. */
const GLOOM = { color: "#1a0833", strength: 0.4, high: 104, light: 1.3 } as const;

/** Where the sun of an eclipse is: up the room from the place it was cast at, on its wall at most. */
function sunOf({ x, y }: SpellZone): Vector {
	return { x, y: Math.max(TILE * 1.5, y - GLOOM.high) };
}

/** How dark an eclipse is now, from 0 to 1: it falls at its beginning and lifts at its end. */
function shadeOf(zone: SpellZone): number {
	return (playOf(zone).opacity ?? 1) * Math.min(1, zone.time / FADES);
}

/** Draws the gloom of an eclipse over the room; one with a light of its own keeps it. */
function drawEclipse(brush: Brush, { game }: Scene): void {
	let zone = game.magic.field.zones.find(({ kind }) => kind === "eclipse");
	if (zone === undefined || gloomOf(game.room) < 1) return;
	let { context } = brush;
	let { columns, rows } = sizeOf(game.room);
	context.globalAlpha = shadeOf(zone) * GLOOM.strength;
	context.fillStyle = GLOOM.color;
	context.fillRect(0, 0, columns * TILE, rows * TILE);
	context.globalAlpha = 1;
}

/** The sun of an eclipse, up the room. */
function darkSun(brush: Brush, zone: SpellZone): Standing[] {
	let sun = { time: zone.time, opacity: shadeOf(zone) };
	return [{ y: FLOOR, draw: () => void drawEffectAt(brush, "eclipse/sun", sunOf(zone), sun) }];
}

/** How darkness draws what its spells do in a room. */
export const DARKNESS_DRAWING: BranchDrawing<"darkness"> = {
	zones: {
		mist: areaOf({
			name: "mist/area",
			radius: MIST.radius,
			wide: { name: "mist/wide", radius: MIST.wider },
		}),
		eclipse: {
			draw: darkSun,
			light: (zone) => ({ ...sunOf(zone), size: GLOOM.light * shadeOf(zone) }),
		},
	},
	falls: {},
	explosions: { eclipse: (_event, foes) => foes.map((foe) => burstAt("eclipse/impact", foe)) },
	tint: drawEclipse,
};
