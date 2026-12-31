/**
 * How metal is drawn in a room: a chain laid link by link from the character to its hook, and a magnet that hangs
 * over the lines it draws with.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellZone } from "~/app/services/game/magic/field";

import { CLAMP, HOOK, MAGNET } from "~/app/services/game/magic/branches/metal/balance";
import { CHAIN_PIECE } from "~/resources/art/spells/metal/links";
import { snap } from "~/resources/art/sprite";

import type { Brush, Standing } from "../scene";

import { castShadow } from "../brush";
import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing, ZoneDrawing } from "./drawing";

import { burstAt } from "./drawing";

/** How high over the floor a chain goes, which is as high as the hands that hold it. */
const HANDS = 7;

/** The sizes between the two a magnet has, open and as it closes. */
const WIDE = {
	open: (MAGNET.radius + MAGNET.wider) / 2,
	shut: (CLAMP.radius + CLAMP.wider) / 2,
} as const;

/** The seconds a magnet takes to open and to go. */
const OPENS = 0.18;

/** Draws a chain: its links cut to its length, from the hook back so they come out of the hand, and its hook. */
function drawChain(brush: Brush, { half, length, next, time, x, y }: SpellZone): void {
	let { context } = brush;
	let long = Math.hypot(half.x, half.y) * 2;
	let turn = Math.atan2(half.y, half.x);
	let isCaught = next.size > 0;
	let opacity = isCaught ? 1 : Math.max(0, Math.min(1, (length - time) / HOOK.fades));
	let to = { x: snap(x + half.x), y: snap(y + half.y - HANDS) };
	context.save();
	context.translate(to.x, to.y);
	context.rotate(turn);
	context.beginPath();
	context.rect(-long, -8, long, 16);
	context.clip();
	for (let along = CHAIN_PIECE; along < long + CHAIN_PIECE; along += CHAIN_PIECE) {
		drawEffectAt(brush, "chains/area", { x: -along, y: 0 }, { time, opacity });
	}
	context.restore();
	drawEffectAt(brush, `chains/${isCaught ? "shut" : "hook"}`, to, { time, turn, opacity });
}

/** A chain among what stands: behind the character that throws it up the room, and over whoever it goes down to. */
function chainOf(brush: Brush, zone: SpellZone): Standing[] {
	let { half, y } = zone;
	let stands = half.y < 0 ? y - half.y - 1 : y + half.y + 1;
	return [{ y: stands, draw: () => drawChain(brush, zone) }];
}

/** A magnet over the lines it draws with. */
const MAGNETS: ZoneDrawing = {
	draw: (brush, { length, radius, time, x, y }) => {
		let opacity = Math.max(0, Math.min(1, time / OPENS, (length - time) / 0.06));
		let look = radius > WIDE.open ? "wide" : "area";
		return [
			{
				y: FLOOR,
				draw: () => void drawEffectAt(brush, `magnet/${look}`, { x, y }, { time, opacity }),
			},
			{
				y: y + 2,
				draw: () => {
					castShadow(brush, x, y, 0.8);
					let drop = Math.max(0, 1 - (length - time) / 0.12) * 12;
					drawEffectAt(brush, "magnet/body", { x, y: y - 6 + drop }, { time, opacity });
				},
			},
		];
	},
	light: ({ time, x, y }) => ({ x, y, size: Math.min(1, 0.4 + time) }),
};

/** How metal draws what its spells do in a room. */
export const METAL_DRAWING: BranchDrawing<"metal"> = {
	zones: { hook: { draw: chainOf }, magnet: MAGNETS, clamp: MAGNETS },
	falls: {},
	explosions: {
		magnet: (event) => [
			burstAt((event.radius ?? 0) > WIDE.shut ? "magnet/explosion" : "magnet/impact", event),
		],
	},
};
