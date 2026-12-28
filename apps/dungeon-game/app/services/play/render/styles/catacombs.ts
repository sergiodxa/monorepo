/**
 * The slabs of the catacombs in a room as they wait, shake and raise their ribs, and the bones of a skeleton mage around
 * whoever they protect.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BoneSlabs } from "~/app/services/game/styles/catacombs/bone-slabs";

import { TILE } from "~/app/services/game/floor";
import { hasBones } from "~/app/services/game/styles/catacombs/bone-shield";
import { BONE_SLABS, slabsOf, slabState } from "~/app/services/game/styles/catacombs/bone-slabs";

import { nearness } from "../../event-sounds";
import { drawEffectAt } from "../studio";

import type { StyleStage } from "./stage";

/** The light of the eyes of a slab that woke, as a share of that of a fire. */
const SHINE = 0.12;

/** The detail in a room. */
export const CATACOMBS_STAGE: StyleStage<BoneSlabs> = {
	sounds: ["catacombs-rattle", "catacombs-ribs"],
	/** The slabs, whose eyes light up as they wake, and the points of the ribs that shake around them. */
	ground(brush, { clock, laid, put }) {
		for (let [index, { x, y }] of laid.things.entries()) {
			let state = slabState(laid, index);
			let isAwake = state === "rattling" || state === "up";
			put(isAwake ? "bone-slab-awake" : "bone-slab", { x: x - TILE / 2, y: y - TILE / 2 });
			if (state === "rattling")
				drawEffectAt(brush, "catacombs/ribs-coming", { x, y }, { time: clock });
		}
	},
	/** The ribs that are up. */
	standing(brush, { laid }) {
		return laid.things.flatMap(({ x, y }, index) => {
			if (slabState(laid, index) !== "up") return [];
			let time = (slabsOf(laid).get(index) ?? 0) - BONE_SLABS.rattles;
			let draw = () => void drawEffectAt(brush, "catacombs/ribs", { x, y }, { time });
			return [{ y: y + BONE_SLABS.radius / 2, draw }];
		});
	},
	/** Draws the bones circling around a foe, so it can be seen that the next blow will be lost. */
	over(brush, scene, foe) {
		if (hasBones(scene.game, foe))
			drawEffectAt(brush, "catacombs/bone-shield", foe, { time: scene.time });
	},
	/** The eyes of the ones that woke. */
	lights({ laid }) {
		return laid.things.flatMap(({ x, y }, index) =>
			slabState(laid, index) === "rattling" ? [{ glow: "fire", x, y, size: SHINE }] : [],
		);
	},
	/** The bones as they begin to shake, and as they come out. */
	hear({ hero }, { from, laid, to }) {
		let seconds = to - from;
		return Array.from(slabsOf(laid), ([index, since]) => {
			let volume = nearness(hero, laid.things[index]!);
			if (since < seconds * 0.99) return ["catacombs-rattle", 0.6 * volume] as const;
			let past = since - BONE_SLABS.rattles;
			return past >= 0 && past < seconds * 0.99
				? (["catacombs-ribs", 0.7 * volume] as const)
				: null;
		}).flatMap((sound) => (sound === null ? [] : [[sound[0], sound[1]]]));
	},
};
