/**
 * How a room draws the iron beast: galloping while it runs, with the dust it lifts behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Ally } from "~/app/services/game/allies/state";

import { IRON_BEAST_LOOK } from "~/resources/art/allies/iron-beast";

import { drawEffectAt } from "../studio";

import type { AllyDrawing } from "./drawing";

import { asCreature } from "./creature";
import { placeOf } from "./drawing";

const CREATURE = asCreature(IRON_BEAST_LOOK.creature);

/** The distance it covers in each half of a gallop, in pixels. */
const STRIDE = 15;

/** The clouds of dust behind a run: how many, how far apart, and the seconds each one takes to go. */
const DUST = { count: 4, apart: 13, each: 0.07 } as const;

/** The same beast at the half of the gallop it is in, by the distance it has run. */
function galloping(ally: Ally): Ally {
	let { action, walked } = ally;
	if (action.kind !== "strike") return ally;
	let isGathered = Math.floor(walked / STRIDE) % 2 === 1;
	return { ...ally, action: { ...action, time: isGathered ? 0 : 1 } };
}

/** How a room draws the iron beast. */
export const IRON_BEAST_DRAWING: AllyDrawing = {
	shadow: CREATURE.shadow,
	tall: 40,
	light: { glow: "metal", size: 0.36 },
	draw: (brush, scene, ally) => {
		let { action } = ally;
		if (action.kind === "strike") {
			let { x, y } = placeOf(ally, scene.time);
			let { aim, time } = action;
			for (let index = DUST.count; index > 0; index--) {
				let since = time - index * DUST.each;
				if (since < 0) continue;
				let far = index * DUST.apart;
				let at = { x: x - aim.x * far, y: y - aim.y * far };
				drawEffectAt(brush, "iron-beast/dust", at, { time: index * DUST.each });
			}
		}
		CREATURE.draw(brush, scene, galloping(ally));
	},
};
