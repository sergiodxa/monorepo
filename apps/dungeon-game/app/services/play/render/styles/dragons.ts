/**
 * The vents of the lair of the dragons in a room: the air that gathers over one before it puffs, the puff in the color of
 * the lair, its light and its sound; and the riddle of the Sphinx on the floor.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellElement } from "~/app/services/game/magic/spells";
import type { DragonColor } from "~/app/services/game/styles/dragons/colors";
import type { Vents } from "~/app/services/game/styles/dragons/vents";

import { TILE } from "~/app/services/game/floor";
import { riddleOf } from "~/app/services/game/styles/dragons/sphinx";
import { ventAt, VENTS } from "~/app/services/game/styles/dragons/vents";
import { isIn } from "~/app/services/game/world/leavings";
import { BLOW_RADIUS } from "~/resources/art/spells/blows/blow-radius";
import { snap } from "~/resources/art/sprite";

import type { Sound } from "../../event-sounds";

import { nearness } from "../../event-sounds";
import { drawRim, fillCircle } from "../marks";
import { drawEffectAt } from "../studio";
import { warningPaint } from "../warning-paint";

import type { StyleStage } from "./stage";

/** How the breath of each color shows: the blow it is drawn with, the light it gives and the paint of its warning. */
const HUES: Readonly<Record<DragonColor, { blow: string; glow: SpellElement; paint: string }>> = {
	red: { blow: "blow/fire", glow: "fire", paint: "#ff9040" },
	blue: { blow: "blow/wave", glow: "water", paint: "#58b8f0" },
	white: { blow: "blow/ice", glow: "ice", paint: "#80dcff" },
	black: { blow: "blow/shade", glow: "darkness", paint: "#b080ff" },
	green: { blow: "blow/venom", glow: "earth", paint: "#a8e848" },
};

/** How far to each side and how high the eyes of a black dragon are, in units. */
const EYES = { apart: 3, high: 46 } as const;

/** The detail in a room. */
export const DRAGONS_STAGE: StyleStage<Vents> = {
	sounds: ["dragons-gather", "dragons-puff"],
	/** Opens the vents in the floor. */
	ground(_brush, { laid, put }) {
		for (let { x, y } of laid.at) put("vent", { x: x - TILE / 2, y: y - TILE / 2 });
	},
	/** The air that gathers, and the puffs. */
	standing(brush, { clock, laid }) {
		return laid.at.flatMap((at, index) => {
			let { kind, share } = ventAt(laid, index, clock);
			if (kind === "quiet") return [];
			if (kind === "glowing") {
				let play = { time: clock, size: 0.6 + share * 0.5 };
				return [{ y: at.y, draw: () => void drawEffectAt(brush, "dragons/gather", at, play) }];
			}
			let play = { time: share * VENTS.puffs, size: VENTS.radius / BLOW_RADIUS };
			return [{ y: at.y, draw: () => void drawEffectAt(brush, HUES[laid.color].blow, at, play) }];
		});
	},
	/** The circle a puff will reach, which fills up until it does. */
	signs({ context, warnings }, { clock, laid }) {
		for (let [index, at] of laid.at.entries()) {
			let { kind, share } = ventAt(laid, index, clock);
			if (kind !== "glowing") continue;
			context.save();
			context.fillStyle = warningPaint(warnings, HUES[laid.color].paint, share > 0.7);
			context.globalAlpha = 0.14 + share * 0.16;
			fillCircle(context, at, Math.round(VENTS.radius * share));
			context.globalAlpha = share > 0.7 ? 1 : 0.7;
			drawRim(context, at, VENTS.radius, clock * 0.8);
			context.restore();
		}
	},
	/** The signs of the riddle of a sphinx, and the eyes of a black dragon inside its own shadow. */
	tells(brush, { game, time }, foe) {
		let riddle = riddleOf(foe);
		for (let [index, sign] of (riddle?.signs ?? []).entries()) {
			let name = index === riddle!.safe ? "dragons/sign-true" : "dragons/sign-false";
			drawEffectAt(brush, name, sign, { time, opacity: Math.min(1, riddle!.time * 4) });
		}
		if (foe.species !== "black-dragon" || !isIn(game.room, "shade", foe)) return;
		if (foe.facing === "up") return;
		let { context } = brush;
		let turned = { left: -22, right: 22, down: 0 }[foe.facing];
		context.fillStyle = "#e0b0ff";
		for (let side of turned === 0 ? [-1, 1] : [0]) {
			let x = foe.x + turned + side * EYES.apart;
			context.fillRect(snap(x) - 1, snap(foe.y - EYES.high), 2, 2);
		}
	},
	/** What is under each vent glows, more as it is about to puff. */
	lights({ clock, laid }) {
		let { glow } = HUES[laid.color];
		return laid.at.map(({ x, y }, index) => {
			let { kind, share } = ventAt(laid, index, clock);
			if (kind === "puffing") return { glow, x, y, size: 0.4 };
			return { glow, x, y, size: kind === "glowing" ? 0.1 + share * 0.16 : 0.1 };
		});
	},
	/** A vent is heard as it takes in air, and again as it lets it out. */
	hear({ hero }, { from, laid, to }) {
		return laid.at.flatMap((at, index): Sound[] => {
			let [before, now] = [ventAt(laid, index, from), ventAt(laid, index, to)];
			if (now.kind === before.kind || now.kind === "quiet") return [];
			let volume = nearness(hero, at);
			return now.kind === "puffing"
				? [["dragons-puff", 0.55 * volume]]
				: [["dragons-gather", 0.4 * volume]];
		});
	},
};
