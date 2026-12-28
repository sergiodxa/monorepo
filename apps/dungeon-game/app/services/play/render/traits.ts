/**
 * What the traits of a foe look like: a light of its own for each around the body, seen in the dark
 * before the fight, the places it will come out at, and the names over it when it notices the character.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Trait } from "~/app/services/game/foes/traits";
import type { Foe, Vector } from "~/app/services/game/types";

import { TRAITS } from "~/app/services/game/balance";
import { FACINGS } from "~/app/services/game/combat";
import { hasteOf, isMirroring, isWarded } from "~/app/services/game/foes/traits";
import { snap } from "~/resources/art/sprite";

import type { Bubble } from "../bubbles";

import { grownBy } from "../foe-size";
import { widthOf, writeEdged } from "../lettering";
import { TRAIT_COLORS } from "../trait-names";

import type { Brush, Scene } from "./scene";

import { drawRim } from "./marks";

/** What a trait is drawn from: the body it goes around, by its feet, and how tall and wide that is. */
interface Body {
	foe: Foe;
	time: number;
	tall: number;
	wide: number;
}

/** The rows between two names, how near the edge of the screen they go, and the room left under what the foe is called. */
const NAMES = { row: 10, edge: 3, clear: 4 } as const;

/** Draws a small square of light by its middle. */
function dot(context: CanvasRenderingContext2D, x: number, y: number, size: number): void {
	context.fillRect(snap(x - size / 2), snap(y - size / 2), size, size);
}

/** Draws a line of dots between two points. */
function line(context: CanvasRenderingContext2D, from: Vector, to: Vector, size: number): void {
	let steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y)));
	for (let step = 0; step <= steps; step++) {
		let share = step / steps;
		dot(context, from.x + (to.x - from.x) * share, from.y + (to.y - from.y) * share, size);
	}
}

/** Each trait around a body. Every one moves in its own way, so two together can still be told apart. */
const SIGNS: Readonly<Record<Trait, (context: CanvasRenderingContext2D, body: Body) => void>> = {
	/** Cracks of light that swell and burst out of the body, again and again. */
	burst(context, { foe, tall, time, wide }) {
		let beat = (time * 1.1) % 1;
		let middle = { x: foe.x, y: foe.y - tall * 0.45 };
		context.globalAlpha = 1 - beat;
		for (let ray = 0; ray < 8; ray++) {
			let turn = (ray / 8) * Math.PI * 2 + 0.3;
			let [x, y] = [Math.cos(turn), Math.sin(turn)];
			let far = wide * (0.6 + beat * 0.8);
			line(
				context,
				{ x: middle.x + x * far, y: middle.y + y * far },
				{ x: middle.x + x * (far + 4), y: middle.y + y * (far + 4) },
				1.5,
			);
		}
	},
	/** A ring on the floor as wide as its protection, with three shields that go around the body. */
	ward(context, { foe, tall, time, wide }) {
		context.globalAlpha = 0.45;
		drawRim(context, foe, TRAITS.ward.radius, time * 0.4);
		context.globalAlpha = 1;
		for (let shield = 0; shield < 3; shield++) {
			let turn = (shield / 3) * Math.PI * 2 + time * 1.6;
			let x = foe.x + Math.cos(turn) * (wide + 4);
			let y = foe.y - tall * 0.45 + Math.sin(turn) * 5;
			context.fillRect(snap(x) - 2, snap(y) - 3, 4, 3);
			context.fillRect(snap(x) - 1, snap(y), 2, 1.5);
		}
	},
	/** Flames that climb from its feet. */
	embers(context, { foe, time, wide }) {
		for (let flame = 0; flame < 7; flame++) {
			let up = (time * 1.4 + flame * 0.37) % 1;
			let x = foe.x + (flame - 3) * (wide / 3) + Math.sin(time * 6 + flame) * 1.5;
			context.globalAlpha = 1 - up * 0.8;
			dot(context, x, foe.y - up * 13, up < 0.4 ? 3 : 1.5);
		}
	},
	/** Waves that open to both sides over its head. */
	call(context, { foe, tall, time }) {
		for (let wave = 0; wave < 3; wave++) {
			let far = ((time * 0.8 + wave / 3) % 1) * 12 + 5;
			context.globalAlpha = 1 - (far - 5) / 12;
			for (let step = -4; step <= 4; step++) {
				let turn = step * 0.16;
				let y = foe.y - tall + Math.sin(turn) * far;
				dot(context, foe.x + Math.cos(turn) * far, y, 1.5);
				dot(context, foe.x - Math.cos(turn) * far, y, 1.5);
			}
		}
	},
	/** Slanted streaks that rise around the body, faster and longer with its wounds. */
	frenzy(context, { foe, tall, time, wide }) {
		let haste = hasteOf(foe);
		for (let streak = 0; streak < 6; streak++) {
			let up = (time * 1.8 * haste + streak * 0.29) % 1;
			let side = streak % 2 === 0 ? 1 : -1;
			let x = foe.x + side * (wide * 0.7 + (streak % 3) * 3);
			let y = foe.y - up * tall;
			context.globalAlpha = 0.9 * (1 - up);
			line(context, { x, y }, { x: x + side * 2, y: y - 5 * haste }, 1.5);
		}
	},
	/** Drops of light drawn into the body from all around. */
	thirst(context, { foe, tall, time, wide }) {
		for (let drop = 0; drop < 8; drop++) {
			let left = 1 - ((time * 0.9 + drop * 0.23) % 1);
			let turn = drop * 2.4;
			let far = left * (wide + 10);
			context.globalAlpha = 1 - left * 0.7;
			let y = foe.y - tall * 0.5 + Math.sin(turn) * far * 0.8;
			dot(context, foe.x + Math.cos(turn) * far, y, 2);
		}
	},
	/** A curved glass before it on the side it faces, which is gone while it is open. */
	mirror(context, { foe, tall, time, wide }) {
		let front = FACINGS[foe.facing];
		let isUp = isMirroring(foe) || foe.action.kind === "idle";
		let middle = Math.atan2(front.y, front.x);
		let glint = (time * 0.7) % 1;
		for (let step = -10; step <= 10; step++) {
			if (!isUp && step % 4 !== 0) continue;
			let turn = middle + step * 0.09;
			let x = foe.x + Math.cos(turn) * (wide + 6);
			let y = foe.y - tall * 0.4 + Math.sin(turn) * (wide + 6);
			let isBright = Math.abs((step + 10) / 20 - glint) < 0.12;
			context.globalAlpha = isUp ? 0.9 : 0.35;
			context.fillStyle = isUp && isBright ? "#ffffff" : TRAIT_COLORS.mirror;
			dot(context, x, y, isUp ? 2.5 : 1);
		}
	},
	/** Wisps that sink from the body into the floor. */
	shadow(context, { foe, tall, time, wide }) {
		for (let wisp = 0; wisp < 8; wisp++) {
			let down = (time * 0.7 + wisp * 0.31) % 1;
			let x = foe.x + (wisp - 3.5) * (wide / 3.5) + Math.sin(time * 3 + wisp * 2) * 2;
			context.globalAlpha = Math.sin(down * Math.PI);
			dot(context, x, foe.y - tall * 0.8 * (1 - down), 2);
		}
		context.globalAlpha = 0.6;
		for (let step = 0; step < 12; step++) {
			let turn = (step / 12) * Math.PI * 2 - time;
			dot(context, foe.x + Math.cos(turn) * wide, foe.y + Math.sin(turn) * wide * 0.4, 2);
		}
	},
};

/** Draws the places a foe will come out at, or its others, which fill up as the moment nears. */
function drawRite(context: CanvasRenderingContext2D, foe: Foe, time: number): void {
	let rite = foe.mind?.rite ?? null;
	if (rite === null) return;
	let share = Math.min(1, rite.time / rite.lasts);
	context.fillStyle = TRAIT_COLORS[rite.kind];
	for (let spot of rite.spots) {
		context.globalAlpha = 0.5 + share * 0.5;
		drawRim(context, spot, 11, -time * 2);
		for (let mote = 0; mote < 6; mote++) {
			let turn = (mote / 6) * Math.PI * 2 + time * 3;
			let far = 11 * (1 - share);
			dot(context, spot.x + Math.cos(turn) * far, spot.y + Math.sin(turn) * far, 2);
		}
	}
	context.globalAlpha = 1;
}

/** Draws the traits of a foe over the dark, and the light on the ones another foe protects. */
export function drawTraits(
	{ context }: Brush,
	{ game, time }: Scene,
	foe: Foe,
	tall: number,
): void {
	let body = { foe, time: time + foe.id * 0.4, tall, wide: 9 * grownBy(foe) };
	context.save();
	for (let trait of foe.traits ?? []) {
		context.fillStyle = TRAIT_COLORS[trait];
		SIGNS[trait](context, body);
	}
	drawRite(context, foe, time);
	if (isWarded(game, foe)) {
		context.globalAlpha = 0.8;
		context.fillStyle = TRAIT_COLORS.ward;
		drawRim(context, foe, 10, -time);
	}
	context.restore();
}

/** How much room the names of the traits of a foe take over its bubble while they show, in units. */
export function traitNamesHeight({
	noticed,
	traits = [],
}: Pick<Foe, "noticed" | "traits">): number {
	return noticed > 0 && traits.length > 0 ? traits.length * NAMES.row + NAMES.clear : 0;
}

/** Writes the names of the traits of a foe over its bubble, each in its color, inside the screen. */
export function drawTraitNames(
	{ context, size }: Brush,
	{ traits: names }: Scene,
	{ foe, tail, y }: Bubble,
): void {
	for (let [index, trait] of [...(foe.traits ?? [])].reverse().entries()) {
		let name = names[trait];
		let wide = widthOf(name);
		let most = size.visible - NAMES.edge - wide;
		let left = Math.max(NAMES.edge, Math.min(most, snap(tail - wide / 2)));
		let baseline = Math.max(
			10 + ((foe.traits?.length ?? 1) - 1 - index) * NAMES.row,
			y - 3 - index * NAMES.row,
		);
		writeEdged(context, name, { x: left, y: baseline }, TRAIT_COLORS[trait]);
	}
}
