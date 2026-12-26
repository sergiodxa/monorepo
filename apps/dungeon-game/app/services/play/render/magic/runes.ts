/**
 * How runes are drawn in a room: the signs that wait on the floor and light up before they go off, the
 * chains that hold, and the ring around the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellZone } from "~/app/services/game/magic/field";

import { BINDING, BLAST, RING, TRACE } from "~/app/services/game/magic/branches/runes/balance";
import { isLit } from "~/app/services/game/magic/branches/runes/craft";

import { FLOOR } from "../marks";
import { drawEffectAt } from "../studio";

import type { BranchDrawing, ZoneDrawing } from "./drawing";

import { areaOf, burstAt, FADES } from "./drawing";

/** The seconds a rune takes to appear on the floor. */
const OPENS = 0.15;

/** A rune on the floor, by the names of its drawing while it waits and once it is about to go off. */
function runeOf(waits: string, lit: string): ZoneDrawing {
	/** Opens as it lands, and fades when nobody stepped on it. */
	function playOf({ length, time }: SpellZone) {
		let left = Math.min(1, Math.max(0, (length - time) / FADES));
		return { time, size: Math.min(1, 0.4 + time / OPENS), opacity: left };
	}
	return {
		draw: (brush, zone) => {
			let play = isLit(zone) ? { time: zone.time } : playOf(zone);
			let draw = () => void drawEffectAt(brush, isLit(zone) ? lit : waits, zone, play);
			return [{ y: FLOOR, draw }];
		},
		light: ({ time, x, y, ...zone }) => ({
			x,
			y,
			size: isLit(zone) ? 0.4 + Math.min(0.5, time) : 0.3,
		}),
	};
}

/** How runes draw what their spells do in a room. */
export const RUNE_DRAWING: BranchDrawing<"runes"> = {
	zones: {
		"blast-rune": runeOf("blast-rune/waits", "blast-rune/lit"),
		"binding-rune": runeOf("binding-rune/waits", "binding-rune/lit"),
		trace: runeOf("blast-rune/trace", "blast-rune/trace-lit"),
		chains: areaOf({
			name: "binding-rune/area",
			radius: BINDING.radius,
			wide: { name: "binding-rune/wide", radius: BINDING.wider },
		}),
		runic: areaOf({
			name: "runic-circle/area",
			radius: RING.radius,
			wide: { name: "runic-circle/wide", radius: RING.wider },
			isFlat: true,
		}),
	},
	falls: {},
	explosions: {
		"blast-rune": (event) => {
			let { radius = BLAST.radius } = event;
			if (radius === TRACE.radius) return [burstAt("blast-rune/trace-impact", event)];
			return [burstAt(`blast-rune/${radius > BLAST.radius ? "wide" : "impact"}`, event)];
		},
		"binding-rune": (event) => {
			let { radius = BINDING.radius } = event;
			return [burstAt(`binding-rune/${radius > BINDING.radius ? "explosion" : "impact"}`, event)];
		},
		"runic-circle": (event) => [
			burstAt("runic-circle/impact", event, (event.radius ?? RING.wider) / RING.wider),
		],
	},
};
