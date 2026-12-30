/**
 * The heads of stone of the Temple of Serpents, whose eyes light up before they spit, and what its monsters do: the cone of
 * a look, the coil that squeezes and the character turned to stone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StoneHeads } from "~/app/services/game/styles/serpents/stone-heads";
import type { Foe, Room, Vector } from "~/app/services/game/types";

import { squeezeOf } from "~/app/services/game/foes/coil";
import { moveOf } from "~/app/services/game/foes/state";
import { stoneOf } from "~/app/services/game/styles/serpents/gaze";
import { lightOf, spitsBetween } from "~/app/services/game/styles/serpents/stone-heads";
import { isWall } from "~/app/services/game/world/geometry";
import { snap } from "~/resources/art/sprite";

import type { Brush, Scene } from "../scene";

import { nearness } from "../../event-sounds";
import { drawRim } from "../marks";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

/** The colors of a look as it comes and as it lands, how many lines it is made of, and where it begins. */
const CONE = { coming: "#ffe040", late: "#ff5040", lands: "#fffbe0", lines: 28, from: 10 } as const;

/** The dots of the row a head is about to spit along: their color and the pixels between two. */
const ROW = { paint: "#a8e848", gap: 7 } as const;

/** The rim of a coil around whoever it holds. */
const RIM = { paint: "#ff6048", radius: 17 } as const;

/** Those whose attack is a look. */
const GAZERS: ReadonlySet<string> = new Set(["basilisk", "gorgon"]);

/** How long the head of a snake has been spitting for, seen from the moment before. */
const SHINE = 0.16;

/** The farthest point of a line from a foe before a wall. */
function endOf(room: Room, { x, y }: Vector, angle: number, reach: number): Vector {
	let [across, down] = [Math.cos(angle), Math.sin(angle)];
	let far: number = CONE.from;
	while (far < reach && !isWall(room, x + across * far, y + down * far)) far += 4;
	return { x: x + across * far, y: y + down * far };
}

/** Draws the place a look covers on the floor: it opens as it comes, and is full of light as it lands. */
function drawCone({ context, warnings }: Brush, { game }: Scene, foe: Foe): void {
	let { action } = foe;
	if (action.kind !== "windup" && action.kind !== "act") return;
	let move = moveOf(game, foe, action.move);
	if (move.kind !== "sweep") return;
	let isLanding = action.kind === "act";
	let share = isLanding ? 1 : Math.min(1, action.time / move.windup);
	let middle = Math.atan2(action.aim.y, action.aim.x);
	let ends = Array.from({ length: CONE.lines + 1 }, (_, line) => {
		let angle = middle + move.arc * ((line / CONE.lines) * 2 - 1);
		return endOf(game.room, foe, angle, move.reach * (0.35 + share * 0.65));
	});
	context.save();
	let isLate = share > 0.7;
	let warning = warningPaint(warnings, isLate ? CONE.late : CONE.coming, isLate);
	context.fillStyle = isLanding ? CONE.lands : warning;
	context.globalAlpha = isLanding ? 0.5 : 0.1 + share * 0.16;
	context.beginPath();
	context.moveTo(foe.x, foe.y);
	for (let { x, y } of ends) context.lineTo(snap(x), snap(y));
	context.fill();
	context.globalAlpha = isLanding ? 1 : 0.5 + share * 0.4;
	for (let end of [ends[0]!, ends.at(-1)!]) {
		let long = Math.hypot(end.x - foe.x, end.y - foe.y);
		for (let far: number = CONE.from; far < long; far += 5) {
			let at = far / long;
			context.fillRect(
				snap(foe.x + (end.x - foe.x) * at),
				snap(foe.y + (end.y - foe.y) * at),
				2,
				2,
			);
		}
	}
	for (let { x, y } of ends) context.fillRect(snap(x), snap(y), 2, 2);
	context.restore();
}

/** The detail in a room. */
export const SERPENTS_STAGE: StyleStage<StoneHeads> = {
	sounds: ["serpents-eyes", "serpents-spit"],
	/** The heads, with their eyes lit while they are about to spit. */
	ground(brush, { clock, laid }) {
		for (let [index, { towards, x, y }] of laid.things.entries()) {
			let isLit = lightOf(laid, index, clock) !== null;
			let isSpitting = lightOf(laid, index, clock - SHINE) !== null;
			let name = `serpents/head-${towards === 1 ? "right" : "left"}`;
			let at = { x: x - towards * 4, y: y - 3 };
			drawEffectAt(brush, isLit || isSpitting ? `${name}-lit` : name, at, { time: clock });
		}
	},
	/** The row each one with its eyes lit is about to spit along. */
	signs({ context }, { clock, laid, room }) {
		context.save();
		context.fillStyle = ROW.paint;
		for (let [index, { towards, x, y }] of laid.things.entries()) {
			let share = lightOf(laid, index, clock);
			if (share === null) continue;
			context.globalAlpha = 0.35 + share * 0.6;
			let shift = (clock * 40) % ROW.gap;
			for (let far = 10 + shift; ; far += ROW.gap) {
				let at = x + towards * far;
				if (isWall(room, at, y)) break;
				context.fillRect(snap(at), snap(y - 1), share > 0.6 ? 4 : 2, 2);
			}
		}
		context.restore();
	},
	/** The look of one that turns to stone, whoever it turned, and the coil of a lamia as it closes. */
	over(brush, scene, foe) {
		let { hero } = scene.game;
		if (GAZERS.has(foe.species)) {
			drawCone(brush, scene, foe);
			let time = stoneOf(scene.game);
			if (time !== null) drawEffectAt(brush, "serpents/crust", hero, { time });
		}
		let squeeze = squeezeOf(foe);
		if (squeeze === null) return;
		let { context } = brush;
		context.save();
		context.fillStyle = warningPaint(brush.warnings, RIM.paint);
		context.globalAlpha = 0.5 + squeeze * 0.5;
		drawRim(context, hero, RIM.radius + (1 - squeeze) * 9, scene.time);
		context.restore();
	},
	/** The light of the eyes. */
	lights({ clock, laid }) {
		return laid.things.flatMap(({ x, y }, index) =>
			lightOf(laid, index, clock) === null
				? []
				: [{ glow: "fire" as const, x, y: y - 6, size: 0.16 }],
		);
	},
	/** The eyes as they light up, and the spit. */
	hear({ hero }, { from, laid, to }) {
		let lit = laid.things.flatMap((head, index) =>
			lightOf(laid, index, from) === null && lightOf(laid, index, to) !== null
				? [["serpents-eyes", 0.5 * nearness(hero, head)] as const]
				: [],
		);
		let spat = spitsBetween(laid, from, to).flatMap(({ head, isFirst }) =>
			isFirst ? [["serpents-spit", 0.6 * nearness(hero, head)] as const] : [],
		);
		return [...lit, ...spat].map(([name, volume]) => [name, volume]);
	},
};
