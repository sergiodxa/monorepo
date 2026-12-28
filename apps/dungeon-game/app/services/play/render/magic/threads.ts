/**
 * How threads are drawn in a room: the nets on the floor, the silk around whoever they hold, and the threads
 * that hang between foes that are tied, which light up as they carry a wound.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellZone } from "~/app/services/game/magic/field";
import type { Foe, Vector } from "~/app/services/game/types";

import { isUnseen } from "~/app/services/game/foes/state";
import { SILK, WEB } from "~/app/services/game/magic/branches/threads/balance";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "../scene";

import { grownBy } from "../../foe-size";
import { drawEffectAt } from "../studio";

import type { BranchDrawing } from "./drawing";

import { areaOf, burstAt, FADES, groundOf } from "./drawing";

/** The height of a foe its threads are tied at, and the one of the knot over it. */
const TIED = { waist: 12, over: 29 } as const;

/** How far a thread hangs, as a share of its length, and how many of its points are each knot of gold. */
const HANGS = { share: 0.16, most: 12, each: 9 } as const;

/** The colors of a thread: its shade, itself, its gold, and all of it while it carries a wound. */
const THREAD = { shade: "#34203c", silk: "#f8f0e0", gold: "#ffd860", lit: "#ffffff" } as const;

/** Draws a thread that hangs between two points, with knots of gold that go along it. */
export function drawThread(
	{ context }: Brush,
	from: Vector,
	to: Vector,
	{ isLit = false, sag = 1, time }: { isLit?: boolean; sag?: number; time: number },
): void {
	let length = Math.hypot(to.x - from.x, to.y - from.y);
	let hangs = Math.min(HANGS.most, length * HANGS.share) * sag;
	let steps = Math.max(1, Math.round(length * 2));
	let runs = Math.floor(time * (isLit ? 60 : 8));
	let points = Array.from({ length: steps + 1 }, (_, index) => {
		let along = index / steps;
		let down = Math.sin(along * Math.PI) * hangs;
		return {
			x: snap(from.x + (to.x - from.x) * along),
			y: snap(from.y + (to.y - from.y) * along + down),
		};
	});
	context.fillStyle = THREAD.shade;
	for (let { x, y } of points) context.fillRect(x - 0.5, y - 0.5, 1.5, 2);
	for (let [index, { x, y }] of points.entries()) {
		let isGold = (((index - runs) % (HANGS.each * 2)) + HANGS.each * 2) % (HANGS.each * 2) < 5;
		let silk = isLit ? THREAD.lit : THREAD.silk;
		context.fillStyle = isGold ? THREAD.gold : silk;
		let size = isLit ? 1.5 : 1;
		context.fillRect(x, y - (isLit ? 0.5 : 0), size, size);
	}
}

/** Draws the silk around every foe that is held by it. */
function drawWrapped(brush: Brush, { game, time }: Scene): void {
	for (let foe of game.room.foes) {
		if (foe.wrapped?.isHeld !== true || isUnseen(foe)) continue;
		drawEffectAt(brush, "web/cocoon", foe, { time, size: grownBy(foe) });
	}
}

/** The foes a zone keeps tied, by their turn around its middle, so its threads go around without crossing. */
function tiedBy({ next, x, y }: SpellZone, foes: ReadonlyArray<Foe>): Foe[] {
	let turnOf = (foe: Foe) => Math.atan2(foe.y - y, foe.x - x);
	let tied = [...next.keys()].flatMap(
		(id) => foes.find((foe) => foe.id === id && !isUnseen(foe)) ?? [],
	);
	return tied.sort((one, other) => turnOf(one) - turnOf(other));
}

/** Draws the threads of each cast from one foe to the next, back to the first, and a knot over each. */
function drawFates(brush: Brush, { game, time }: Scene): void {
	for (let zone of game.magic.field.zones) {
		if (zone.kind !== "fates") continue;
		let foes = tiedBy(zone, game.room.foes);
		let ties = foes.length > 2 ? foes.length : foes.length - 1;
		brush.context.globalAlpha = Math.max(0, Math.min(1, (zone.length - zone.time) / FADES));
		for (let index = 0; index < ties; index++) {
			let [from, to] = [foes[index]!, foes[(index + 1) % foes.length]!];
			let isLit = [from, to].some(({ id }) => (zone.next.get(id) ?? 0) > zone.time);
			let at = ({ x, y }: Foe) => ({ x, y: y - TIED.waist });
			drawThread(brush, at(from), at(to), { isLit, time });
		}
		brush.context.globalAlpha = 1;
		for (let foe of foes) {
			let over = TIED.over * grownBy(foe);
			drawEffectAt(brush, "tied-fates/knot", { x: foe.x, y: foe.y - over }, { time });
		}
	}
}

/** How threads draw what their spells do in a room. */
export const THREAD_DRAWING: BranchDrawing<"threads"> = {
	zones: {
		web: {
			...areaOf({
				name: "web/area",
				radius: WEB.radius,
				wide: { name: "web/wide", radius: WEB.wider },
				isFlat: true,
			}),
			light: ({ x, y }) => ({ x, y, size: 0.4 }),
		},
		fates: { draw: () => [], light: ({ x, y }) => ({ x, y: y - TIED.waist, size: 0.35 }) },
		silk: {
			...groundOf("giant-spider/silk", SILK.radius),
			light: ({ x, y }) => ({ x, y, size: 0.25 }),
		},
	},
	falls: {},
	explosions: {
		web: (event) => [burstAt("web/opens", event, (event.radius ?? WEB.radius) / WEB.radius)],
	},
	standing: { "web/opens": "floor", "giant-spider/rise": "floor" },
	over: (brush, scene) => {
		drawWrapped(brush, scene);
		drawFates(brush, scene);
	},
};
