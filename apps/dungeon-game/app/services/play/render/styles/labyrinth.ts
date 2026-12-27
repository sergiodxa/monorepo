/**
 * The Labyrinth in a room: the prints, whose light goes over them toward the way out, the statues, and the eyes of
 * the gargoyle that waits among them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Maze } from "~/app/services/game/styles/labyrinth/maze";

import { isPosing } from "~/app/services/game/styles/labyrinth/craft";

import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** How bright the prints are, how much the light that passes over them adds, and how many it goes over in a second. */
const GLOW = { least: 0.2, more: 0.55, pace: 7, gap: 12 } as const;

/** How high the eyes of a statue are over its feet. */
const EYES = 26;

/** The detail in a room. */
export const LABYRINTH_STAGE: StyleStage<Maze> = {
	/** Presses the prints in the floor. */
	ground(brush, { laid }) {
		for (let { turn, x, y } of laid.prints)
			drawEffectAt(brush, `labyrinth/print-${turn}`, { x, y }, { time: 0, opacity: 0.3 });
	},
	standing(brush, { laid }) {
		return laid.statues.map(({ x, y }) => ({
			y,
			draw: () => void drawEffectAt(brush, "labyrinth/statue", { x, y }, { time: 0 }),
		}));
	},
	/** The light that runs along the prints, over the dark, and the eyes of whoever is no statue. */
	signs(brush, { clock, laid, scene }) {
		for (let [index, { turn, x, y }] of laid.prints.entries()) {
			let behind = (((clock * GLOW.pace - index) % GLOW.gap) + GLOW.gap) % GLOW.gap;
			let opacity = GLOW.least + GLOW.more * Math.max(0, 1 - behind / 4);
			drawEffectAt(brush, `labyrinth/print-${turn}`, { x, y }, { time: 0, opacity });
		}
		for (let foe of scene.game.room.foes) {
			if (!isPosing(foe)) continue;
			let at = { x: foe.x, y: foe.y - EYES };
			drawEffectAt(brush, "labyrinth/eyes", at, { time: clock + foe.id });
		}
	},
};
