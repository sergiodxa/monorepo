/**
 * What the deep snow of the lair shows in a room: its heaps, and the prints whoever walks leaves in them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Patches } from "~/app/services/game/styles/crypt/patches";
import type { Room, Vector } from "~/app/services/game/types";

import { flies } from "~/app/services/game/foes/flight";
import { isOnPatch } from "~/app/services/game/styles/crypt/patches";
import { grain } from "~/resources/art/sketch";
import { snap } from "~/resources/art/sprite";
import { patchTileAt } from "~/resources/art/styles/crypt/patches";

import type { StyleStage } from "./stage";

import { cornerOf } from "./draw";

/** The prints: how far apart they are in pixels, the seconds until the wind fills them, and how many a room keeps. */
const PRINTS = { apart: 9, stays: 12, most: 160, paint: "#8490b8" } as const;

/** The tile of a patch with snow on its four sides, where old blood may lie. */
const WHOLE = 15;

/** The prints of each room, and where each one who walks in it left the last. */
const TRACKS = new WeakMap<
	Room,
	{ prints: (Vector & { since: number })[]; last: WeakMap<object, Vector & { side: number }> }
>();

/** The detail in a room. */
export const LAIR_STAGE: StyleStage<Patches> = {
	/** Lays the snow, and over it the prints of everybody on foot, the freshest ones darker. */
	ground({ context }, { laid, put, room, scene }) {
		let { rows } = laid;
		for (let [row, line] of rows.entries()) {
			for (let [column, tile] of Array.from(line).entries()) {
				if (tile !== "x") continue;
				let shape = patchTileAt(rows, column, row);
				put(`snow-${shape}`, cornerOf(column, row));
				let chance = grain(column, row, 5);
				if (shape === WHOLE && chance > 0.72)
					put(`snow-stain-${chance > 0.86 ? 0 : 1}`, cornerOf(column, row));
			}
		}
		if (room !== scene.game.room) return;
		let tracks = TRACKS.get(room) ?? { prints: [], last: new WeakMap() };
		TRACKS.set(room, tracks);
		let { time } = scene;
		for (let one of [scene.game.hero, ...room.foes.filter(({ species }) => !flies(species))]) {
			let last = tracks.last.get(one);
			let far = last === undefined ? Infinity : Math.hypot(one.x - last.x, one.y - last.y);
			if (far < PRINTS.apart) continue;
			let side = -(last?.side ?? 1);
			tracks.last.set(one, { x: one.x, y: one.y, side });
			let isAcross = last !== undefined && Math.abs(one.x - last.x) > Math.abs(one.y - last.y);
			let at = isAcross ? { x: one.x, y: one.y + side * 2 - 1 } : { x: one.x + side * 3, y: one.y };
			if (isOnPatch(laid, at)) tracks.prints.push({ ...at, since: time });
		}
		tracks.prints = tracks.prints
			.filter(({ since }) => time - since < PRINTS.stays && time >= since)
			.slice(-PRINTS.most);
		context.save();
		context.fillStyle = PRINTS.paint;
		for (let { since, x, y } of tracks.prints) {
			context.globalAlpha = 0.85 * (1 - (time - since) / PRINTS.stays);
			context.fillRect(snap(x) - 1, snap(y) - 1, 3, 2);
		}
		context.restore();
	},
};
