/**
 * How the detail of the Gate of Demons shows in a room: glyphs that light under whoever steps on them and the columns of fire
 * they call, the ring a greater demon opens, and the thread of the succubus.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "~/app/services/game/engine";
import type { Glyphs } from "~/app/services/game/styles/gate/glyphs";
import type { Foe } from "~/app/services/game/types";

import { quarryOf } from "~/app/services/game/allies/state";
import { TILE } from "~/app/services/game/floor";
import { glyphAt, GLYPHS } from "~/app/services/game/styles/gate/glyphs";
import { snap } from "~/resources/art/sprite";

import type { Sound } from "../../event-sounds";
import type { Brush } from "../scene";

import { nearness } from "../../event-sounds";
import { drawRim, fillCircle } from "../marks";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

/** The colors of the circle a column will burn, and the share of its warning from which it is about to come. */
const WARNING = { paint: "#ff6048", late: "#ff2838", from: 0.7 } as const;

/** The thread: how far ahead of her and how high her hand is, how high it reaches whoever it goes to, how far it waves, and its colors from its edge to its heart. */
const THREAD = {
	ahead: 8,
	hand: 21,
	lift: 9,
	sway: 3,
	edge: "#8c70c8",
	pale: "#e0d0ff",
	heart: "#ffffff",
} as const;

/** The size of the flames of the ring of a greater demon, from its first sign until it opens whole. */
const RING = { small: 0.4, whole: 0.68 } as const;

/** Draws the thread between a succubus and whoever it reaches, longer while she still reaches out. */
function drawThread(
	{ context }: Brush,
	foe: Foe,
	{ game, time }: { game: Game; time: number },
): void {
	let { action } = foe;
	if ((action.kind !== "windup" && action.kind !== "act") || action.move !== "pale-thread") return;
	let to = quarryOf(game, foe);
	let share = action.kind === "windup" ? Math.min(0.55, action.time * 0.7) : 1;
	let hand = { x: foe.x + Math.sign(to.x - foe.x) * THREAD.ahead, y: foe.y - THREAD.hand };
	let way = { x: to.x - hand.x, y: to.y - THREAD.lift - hand.y };
	let far = Math.max(1, Math.hypot(way.x, way.y));
	let dots = Math.max(1, Math.round(far * share));
	context.save();
	for (let [thick, color] of [
		[4, THREAD.edge],
		[2.5, THREAD.pale],
		[1, THREAD.heart],
	] as const) {
		context.fillStyle = color;
		context.globalAlpha = thick === 4 ? 0.55 : 1;
		for (let dot = 0; dot < dots; dot++) {
			let along = dot / far;
			let wave = Math.sin(dot * 0.16 + time * 9) * THREAD.sway * Math.sin(along * Math.PI);
			let x = hand.x + way.x * along;
			let y = hand.y + way.y * along + wave;
			context.fillRect(snap(x - thick / 2), snap(y - thick / 2), thick, thick);
		}
	}
	if (action.kind === "act") {
		for (let bead = 0; bead < 4; bead++) {
			let along = 1 - ((time * 1.1 + bead / 4) % 1);
			let x = hand.x + way.x * along;
			let y = hand.y + way.y * along;
			context.fillStyle = bead % 2 === 0 ? "#a8f088" : "#80c0ff";
			context.fillRect(snap(x - 2), snap(y - 2), 4, 4);
		}
	}
	context.restore();
}

/** Draws the ring around a greater demon while it opens. */
function drawRingOf(brush: Brush, foe: Foe, time: number): void {
	let { action } = foe;
	if ((action.kind !== "windup" && action.kind !== "act") || action.move !== "imp-ring") return;
	let grown = action.kind === "act" ? 1 : Math.min(1, action.time / 0.8);
	let size = RING.small + (RING.whole - RING.small) * grown;
	drawEffectAt(brush, "gate/ring", foe, { time, size });
}

/** The detail in a room. */
export const GATE_STAGE: StyleStage<Glyphs> = {
	sounds: ["gate-glyph", "gate-column"],
	/** The glyphs, dark or lit. */
	ground(_brush, { clock, laid, put }) {
		for (let [index, { x, y }] of laid.things.entries()) {
			let { kind } = glyphAt(laid, index, clock);
			let isLit = kind === "lit" || kind === "burning";
			put(isLit ? "glyph-lit" : "glyph", { x: x - TILE / 2, y: y - TILE / 2 });
		}
	},
	/** The columns of fire. */
	standing(brush, { clock, laid }) {
		return laid.things.flatMap((at, index) => {
			let { kind, share } = glyphAt(laid, index, clock);
			if (kind !== "burning") return [];
			let time = share * GLYPHS.lasts;
			return [{ y: at.y + 6, draw: () => void drawEffectAt(brush, "gate/column", at, { time }) }];
		});
	},
	/** The circle a column will burn, which fills up until it comes. */
	signs({ context, warnings }, { clock, laid }) {
		for (let [index, at] of laid.things.entries()) {
			let { kind, share } = glyphAt(laid, index, clock);
			if (kind !== "lit") continue;
			context.save();
			let isLate = share > WARNING.from;
			context.fillStyle = warningPaint(warnings, isLate ? WARNING.late : WARNING.paint, isLate);
			context.globalAlpha = 0.14 + share * 0.18;
			fillCircle(context, at, Math.round(GLYPHS.radius * share));
			context.globalAlpha = share > WARNING.from ? 1 : 0.7;
			drawRim(context, at, GLYPHS.radius, clock * 0.8);
			context.restore();
		}
	},
	/** The ring of a greater demon and the thread of a succubus. */
	over(brush, { game, time }, foe) {
		if (foe.species === "greater-demon") drawRingOf(brush, foe, time);
		if (foe.species === "succubus") drawThread(brush, foe, { game, time });
	},
	/** A glyph glows low, more once it is lit, and its column lights the room. */
	lights({ clock, laid }) {
		return laid.things.map(({ x, y }, index) => {
			let { kind, share } = glyphAt(laid, index, clock);
			if (kind === "burning") return { glow: "fire", x, y: y - 16, size: 0.55 };
			return { glow: "fire", x, y, size: kind === "lit" ? 0.14 + share * 0.2 : 0.08 };
		});
	},
	/** A glyph as it lights, and its column. */
	hear({ hero }, { from, laid, to }) {
		return laid.things.flatMap((at, index): Sound[] => {
			let [before, now] = [glyphAt(laid, index, from), glyphAt(laid, index, to)];
			if (now.kind === before.kind) return [];
			let volume = nearness(hero, at);
			if (now.kind === "lit") return [["gate-glyph", 0.6 * volume]];
			return now.kind === "burning" ? [["gate-column", 0.7 * volume]] : [];
		});
	},
};
