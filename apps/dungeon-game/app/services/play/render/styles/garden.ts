/**
 * The briars of the Wild Garden in a room, asleep, budding and up, the vine a snap-plant throws and the pollen a
 * pink slime lets out.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Briar, Briars } from "~/app/services/game/styles/garden/briars";
import type { Foe, Vector } from "~/app/services/game/types";

import { TILE } from "~/app/services/game/floor";
import { briarAt } from "~/app/services/game/styles/garden/briars";
import { MANDRAKE } from "~/app/services/game/styles/garden/mandrake";
import { SNAP_PLANT } from "~/app/services/game/styles/garden/snap-plant";
import { pollenOn } from "~/app/services/game/styles/slimes/craft";
import { snap } from "~/resources/art/sprite";

import type { Sound } from "../../event-sounds";
import type { Brush } from "../scene";

import { nearness } from "../../event-sounds";
import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** How long the thorns take to come up and to go down, as shares of their time up. */
const SPRING = { up: 0.1, down: 0.88 } as const;

/** The vine: how high over its feet it leaves, how thick it is, and its colors. */
const VINE = {
	lift: 10,
	thick: 2.5,
	edge: "#1d1626",
	skin: "#5ca850",
	shine: "#b0e070",
	hook: "#e87098",
} as const;

/** The rings of a scream: the seconds they take, how high over the feet they leave, and how they are drawn. */
const SCREAM_RINGS = { lasts: 0.7, lift: 8, thick: 2, paint: "#ffe6b0" } as const;

/** The middles of the pieces a line is drawn with, one for each tile it goes over or as many times that as it is asked. */
function piecesOf({ from, to }: Briar, times = 1): Vector[] {
	let count = Math.round((Math.hypot(to.x - from.x, to.y - from.y) / TILE) * times);
	return Array.from({ length: count }, (_, index) => {
		let share = (index + 0.5) / count;
		return { x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
	});
}

/** The middle of a line, where it is heard from. */
function middleOf({ from, to }: Briar): Vector {
	return { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
}

/** Draws the vine of a snap-plant from its foot to as far as it has gone, out and back. */
function drawVine({ context }: Brush, foe: Foe): void {
	let { action } = foe;
	if (action.kind !== "act" || action.move !== "snap-vine") return;
	let move = SNAP_PLANT.species.moves.find(({ id }) => id === "snap-vine");
	if (move?.kind !== "sweep") return;
	let share = Math.min(1, action.time / action.length);
	let far = move.reach * Math.sin(Math.min(1, share * 1.15 + 0.1) * Math.PI * 0.86);
	let { aim } = action;
	let at = (along: number): Vector => {
		let wave = Math.sin(along * 0.14 + share * 6) * 3 * Math.min(1, (far - along) / 20);
		return {
			x: foe.x + aim.x * along - aim.y * wave,
			y: foe.y - VINE.lift + aim.y * along + aim.x * wave,
		};
	};
	context.save();
	for (let [paint, thick, shift] of [
		[VINE.edge, VINE.thick + 2, 0],
		[VINE.skin, VINE.thick, 0],
		[VINE.shine, 1, -1],
	] as const) {
		context.fillStyle = paint;
		for (let along = 6; along <= far; along++) {
			let { x, y } = at(along);
			context.fillRect(snap(x - thick / 2), snap(y - thick / 2 + shift), thick, thick);
		}
	}
	let tip = at(far);
	context.fillStyle = VINE.edge;
	context.fillRect(snap(tip.x - 4), snap(tip.y - 4), 8, 8);
	context.fillStyle = VINE.hook;
	context.fillRect(snap(tip.x - 3), snap(tip.y - 3), 6, 6);
	context.restore();
}

/** Draws the scream of a mandrake: three rings that go out from its mouth as far as it hurts, and thin out. */
function drawScream({ context }: Brush, foe: Foe): void {
	let { action } = foe;
	if ((action.kind !== "act" && action.kind !== "rest") || action.time > SCREAM_RINGS.lasts) return;
	let move = MANDRAKE.species.moves.find(({ id }) => id === "mandrake-scream");
	if (move?.kind !== "slam") return;
	context.save();
	context.lineWidth = SCREAM_RINGS.thick;
	context.strokeStyle = SCREAM_RINGS.paint;
	for (let late of [0, 0.18, 0.36]) {
		let share = (action.time / SCREAM_RINGS.lasts - late) / (1 - 0.36);
		if (share <= 0 || share >= 1) continue;
		context.globalAlpha = 0.9 * (1 - share);
		context.beginPath();
		context.arc(foe.x, foe.y - SCREAM_RINGS.lift, 6 + (move.radius - 6) * share, 0, Math.PI * 2);
		context.stroke();
	}
	context.restore();
}

/** Draws the pollen around a slime, as wide as it reaches now. */
function drawPollen(brush: Brush, foe: Foe, time: number): void {
	let share = pollenOn(foe);
	if (share === null) return;
	drawEffectAt(brush, "garden/pollen", foe, { time, size: 0.3 + share * 0.7, opacity: 0.9 });
}

/** The detail in a room. */
export const GARDEN_STAGE: StyleStage<Briars> = {
	sounds: ["briar-buds", "briar-thorns"],
	/** The canes asleep, which stay in sight so their way is always known. */
	ground(brush, { clock, laid }) {
		for (let line of laid.lines) {
			if (briarAt(line, clock).kind === "up") continue;
			let name = line.from.y === line.to.y ? "garden/briar-x" : "garden/briar-y";
			for (let at of piecesOf(line)) drawEffectAt(brush, name, at, { time: 0 });
		}
	},
	/** The stumps, and the thorns while they are up. */
	standing(brush, { clock, laid }) {
		return laid.lines.flatMap((line) => {
			let state = briarAt(line, clock);
			let stumps = [line.from, line.to].map((at) => ({
				y: at.y,
				draw: () => void drawEffectAt(brush, "garden/stump", at, { time: 0 }),
			}));
			if (state.kind !== "up") return stumps;
			let { share } = state;
			let isWhole = share > SPRING.up && share < SPRING.down;
			let frame = share < SPRING.up / 2 || share > (1 + SPRING.down) / 2 ? 0 : 1;
			let thorns = piecesOf(line, 1.5).map((at) => ({
				y: at.y,
				draw: () => void drawEffectAt(brush, "garden/thorns", at, { time: isWhole ? 2 : frame }),
			}));
			return [...stumps, ...thorns];
		});
	},
	/** The buds that open one after another while the thorns are about to come. */
	signs(brush, { clock, laid }) {
		for (let line of laid.lines) {
			let state = briarAt(line, clock);
			if (state.kind !== "budding") continue;
			let pieces = piecesOf(line);
			for (let [index, at] of pieces.entries()) {
				let late = (index / pieces.length) * 0.3;
				let open = Math.min(3, Math.max(0, Math.floor((state.share - late) * 5.4)));
				drawEffectAt(brush, "garden/bud", at, { time: open });
			}
		}
	},
	/** The vine of a snap-plant, the scream of a mandrake and the pollen of a slime. */
	over(brush, { time }, foe) {
		if (foe.species === "snap-plant") drawVine(brush, foe);
		if (foe.species === "mandrake") drawScream(brush, foe);
		if (foe.species === "pink-slime") drawPollen(brush, foe, time);
	},
	/** The glow of the buds as they open. */
	lights({ clock, laid }) {
		return laid.lines.flatMap((line) => {
			let state = briarAt(line, clock);
			if (state.kind !== "budding") return [];
			return piecesOf(line).map(({ x, y }) => ({
				glow: "fire" as const,
				x,
				y,
				size: 0.06 + state.share * 0.12,
			}));
		});
	},
	/** The creak of the buds, and the thorns as they come out. */
	hear({ hero }, { from, laid, to }) {
		return laid.lines.flatMap((line): Sound[] => {
			let [before, now] = [briarAt(line, from), briarAt(line, to)];
			if (now.kind === before.kind) return [];
			let volume = nearness(hero, middleOf(line));
			if (now.kind === "budding") return [["briar-buds", 0.6 * volume]];
			return now.kind === "up" ? [["briar-thorns", 0.7 * volume]] : [];
		});
	},
};
