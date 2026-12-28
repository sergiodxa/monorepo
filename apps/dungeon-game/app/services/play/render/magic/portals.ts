/**
 * How portals are drawn in a room: two doors that stand, one blue and one orange, the trail of a blink from
 * where it left, and the wheel around whoever changes places.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellEvent, SpellZone } from "~/app/services/game/magic/field";
import type { Vector } from "~/app/services/game/types";

import { SWAP } from "~/app/services/game/magic/branches/portals/balance";
import { endsOf } from "~/app/services/game/magic/branches/portals/craft";

import type { Brush, Scene, Standing } from "../scene";

import { drawEffectAt } from "../studio";

import type { BranchDrawing, Burst, SpellLight } from "./drawing";

import { burstAt, playOf } from "./drawing";

/** The seconds a door takes to open to its whole height. */
const OPENS = 0.25;

/** The distance between two marks of the trail of a blink, in units. */
const APART = 14;

/** How high the light of a door is, in units, and its size. */
const LIGHT = { high: 18, size: 0.55 } as const;

/** The two doors, each at its turn among what stands. */
function drawDoors(brush: Brush, zone: SpellZone): Standing[] {
	let play = { ...playOf(zone), size: Math.min(1, zone.time / OPENS) };
	return endsOf(zone).map((end, index) => ({
		y: end.y,
		draw: () =>
			void drawEffectAt(brush, index === 0 ? "two-doors/near" : "two-doors/far", end, play),
	}));
}

/** The light of the door that opens far away; its pair shines as the place of the spell. */
function farLights({ game }: Scene): SpellLight[] {
	return game.magic.field.zones
		.filter(({ kind }) => kind === "doors")
		.map((zone) => {
			let [, { x, y }] = endsOf(zone);
			return { glow: "portals", x, y: y - LIGHT.high, size: LIGHT.size };
		});
}

/** What a blink leaves behind: a door where it left, another where it ends, and a trail in between. */
function blinked({ to: from, x, y }: SpellEvent): Burst[] {
	if (from === undefined) return [];
	let marks = Math.floor(Math.hypot(x - from.x, y - from.y) / APART);
	let at = (share: number): Vector => ({
		x: from.x + (x - from.x) * share,
		y: from.y + (y - from.y) * share,
	});
	let trail = Array.from({ length: Math.max(0, marks - 1) }, (_, index) =>
		burstAt("blink/trail", at((index + 1) / marks)),
	);
	return [burstAt("blink/leaves", from), ...trail, burstAt("blink/arrives", { x, y })];
}

/** The wheels of a change of places, one around each of the two. */
function swapped({ radius = SWAP.burst.radius, to, x, y }: SpellEvent): Burst[] {
	let size = radius / SWAP.burst.radius;
	return [{ x, y }, ...(to === undefined ? [] : [to])].map((at) => burstAt("swap/wheel", at, size));
}

/** How portals draw what their spells do in a room. */
export const PORTAL_DRAWING: BranchDrawing<"portals"> = {
	zones: {
		doors: {
			draw: drawDoors,
			light: (zone) => {
				let [{ x, y }] = endsOf(zone);
				return { x, y: y - LIGHT.high, size: LIGHT.size };
			},
		},
	},
	falls: {},
	explosions: {
		blink: blinked,
		swap: swapped,
		"two-doors": (event) => [
			burstAt(event.to === undefined ? "two-doors/opens" : "two-doors/unfolds", event),
		],
	},
	standing: {
		"blink/leaves": "standing",
		"blink/arrives": "standing",
		"swap/wheel": "floor",
		"winged-messenger/rise": "standing",
	},
	carried: { draw: () => [], lights: farLights },
};
