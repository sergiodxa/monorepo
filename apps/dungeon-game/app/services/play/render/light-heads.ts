/**
 * The five heads of light of the set of Tiamat: the sparks of the elements the hits have taken, which turn around the
 * character, and the heads that come out of it on their necks once there are five and go for whoever is near.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";

import { featsOf } from "~/app/services/game/named/feats";
import { powerWith } from "~/app/services/game/named/using";
import { snap } from "~/resources/art/sprite";
import { mix, OUTLINE, TONES } from "~/resources/art/tiamat/colors";

import type { Brush, Scene } from "./scene";

import { drawHero } from "./hero";

/** A head that looks to the right, with its jaws closed and open: horns, light, body, shadow, eye and teeth. */
const HEADS = {
	calm: [
		".oo...............",
		"ohho..............",
		".ohhoo............",
		"..ohhoooo.........",
		".ooolllllooo......",
		"ohholbbelbllooooo.",
		".oolbbbbbbbbllllbo",
		"..obbbbbbbbbbbbbso",
		"..osbbbwsssssssso.",
		"..osssooooooooooo.",
		"...ooo............",
	],
	open: [
		".oo...............",
		"ohho.......oooo...",
		".ohhoo..oooolllo..",
		"..ohhoooollllbbbo.",
		".ooolllllbbbbsso..",
		"ohholbbelbbwowo...",
		".oolbbbbbooo......",
		"..obbbbbsoowowo...",
		"..osbbbbbbbbbbso..",
		"..ossssssssssso...",
		"...ooooooooooo....",
	],
} as const;

/** The point of a head its neck reaches, from its upper left corner. */
const NAPE = { x: 5, y: 7 } as const;

/** Where each head waits, from the feet of the character: to a side and over the floor, in pixels. */
const WAITS = [
	{ x: -42, y: 30 },
	{ x: -29, y: 52 },
	{ x: -3, y: 63 },
	{ x: 29, y: 52 },
	{ x: 42, y: 30 },
] as const;

/** Where the necks come out of the character, over its feet. */
const CHEST = 15;

/** The steps a neck is drawn in, and how wide it is at its root and by the head, and how far it arches over both, in pixels. */
const NECK = { steps: 40, root: 7, tip: 5, arch: 14 } as const;

/** Seconds a head takes to come out, to reach whoever it strikes, to come back and to vanish. */
const PACE = { rises: 0.3, reaches: 0.07, returns: 0.28, fades: 0.3 } as const;

/** How the sparks turn around the character: how far, how high and how many turns a second. */
const SPARKS = { across: 13, down: 4, over: 15, turns: 0.45 } as const;

/** The colors of each head by the keys of its drawing, paler than those of Tiamat herself. */
const COLORS = TONES.map(([light, body, shadow, eye]) => ({
	o: OUTLINE,
	l: mix(light, "#ffffff", 0.35),
	b: mix(body, "#ffffff", 0.12),
	s: shadow,
	e: eye,
	h: "#fff4d8",
	w: "#ffffff",
}));

/** A point some way from one to another. */
function between(from: Vector, to: Vector, share: number): Vector {
	return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
}

/** Draws a neck along its bend: a crest and an outline under it, then its shadow, its scales and its light. */
function drawNeck({ context }: Brush, from: Vector, to: Vector, colors: (typeof COLORS)[number]) {
	let bend = { x: from.x + (to.x - from.x) * 0.3, y: Math.min(from.y, to.y) - NECK.arch };
	let spots = Array.from({ length: NECK.steps + 1 }, (_, step) => {
		let share = step / NECK.steps;
		let at = between(between(from, bend, share), between(bend, to, share), share);
		return { ...at, wide: Math.round(NECK.root + (NECK.tip - NECK.root) * share), step };
	});
	let layer = (color: string, grows: number, x: number, y: number, every = 1) => {
		context.fillStyle = color;
		for (let spot of spots) {
			if (spot.step % every !== 0) continue;
			let size = Math.max(1, spot.wide + grows);
			context.fillRect(snap(spot.x - size / 2 + x), snap(spot.y - size / 2 + y), size, size);
		}
	};
	layer(colors.o, 2, 0, 0);
	layer(colors.s, 0, 0, 0);
	layer(colors.b, -2, -0.6, -0.8);
	layer(colors.l, -5, -1.2, -1.4, 4);
}

/** Draws a head by its nape, turned to the side it looks to. */
function drawHead(
	{ context }: Brush,
	{ x, y }: Vector,
	{ colors, isLeft, isOpen }: { colors: (typeof COLORS)[number]; isLeft: boolean; isOpen: boolean },
): void {
	for (let [down, row] of HEADS[isOpen ? "open" : "calm"].entries()) {
		for (let [across, key] of Array.from(row).entries()) {
			if (key === ".") continue;
			context.fillStyle = colors[key as keyof typeof colors];
			let column = isLeft ? NAPE.x - across : across - NAPE.x;
			context.fillRect(snap(x) + column, snap(y) - NAPE.y + down, 1, 1);
		}
	}
}

/** Draws a spark for each element the hits have taken since the heads last came out. */
function drawSparks({ context }: Brush, { effects, game, time }: Scene, count: number): void {
	let { x, y } = game.hero;
	let turn = effects.calm ? 0 : time * SPARKS.turns;
	for (let index = 0; index < count; index++) {
		let angle = (turn + index / TONES.length) * Math.PI * 2;
		let left = snap(x + Math.cos(angle) * SPARKS.across);
		let top = snap(y - SPARKS.over + Math.sin(angle) * SPARKS.down);
		let colors = COLORS[index]!;
		context.fillStyle = colors.o;
		context.fillRect(left - 2, top - 2, 5, 5);
		context.fillStyle = colors.b;
		context.fillRect(left - 1, top - 1, 3, 3);
		context.fillStyle = colors.w;
		context.fillRect(left, top, 1, 1);
	}
}

/** Draws the heads of light behind the character while they are out, over everybody else, and before that the elements on their way. */
export function drawLightHeads(brush: Brush, scene: Scene): void {
	let { effects, game, time } = scene;
	let power = powerWith(game.progress.gear, "heads");
	if (power === null) return;
	let { heads, taken } = featsOf(game.hero);
	if (heads === null) {
		drawSparks(brush, scene, taken.length);
		return;
	}
	let { context } = brush;
	let { x, y } = game.hero;
	let chest = { x, y: y - CHEST };
	let last = power.rises + heads.powers.length * power.apart + power.stays;
	let out = Math.min(1, heads.time / PACE.rises);
	context.save();
	context.globalAlpha = Math.min(1, Math.max(0, (last - heads.time) / PACE.fades)) * 0.92;
	for (let index of [2, 1, 3, 0, 4]) {
		let since = heads.time - (power.rises + index * power.apart);
		let prey = heads.struck[index] ?? null;
		let sway = effects.calm ? 0 : Math.sin(time * 6 + index * 1.7) * 1.5;
		let { x: aside, y: over } = WAITS[index]!;
		let rest = between(chest, { x: x + aside, y: y - over + sway }, 1 - (1 - out) ** 2);
		let isGoing = prey !== null && since < PACE.reaches;
		let back = 1 - (since - PACE.reaches) / PACE.returns;
		let reach = isGoing ? since / PACE.reaches : Math.min(1, Math.max(0, back));
		let at = prey === null ? rest : between(rest, { x: prey.x, y: prey.y - 12 }, reach);
		let isLeft = prey === null || reach === 0 ? aside < 0 : prey.x < x;
		let colors = COLORS[index]!;
		drawNeck(brush, chest, at, colors);
		drawHead(brush, at, { colors, isLeft, isOpen: reach > 0 || (since < 0 && since > -0.15) });
	}
	context.restore();
	drawHero(brush, scene);
}
