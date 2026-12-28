/**
 * What the Skeleton Mage puts on another: three small bones that go around it, so faint that whoever they guard is
 * seen through them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Palette } from "../../sprite";
import type { StyleEffects } from "../look";

import { limb } from "../../creatures/figure";
import { animate, around } from "../../spells/effect";

import { smallBone } from "./skeleton-mage";

/** Bone and cold light, thinner for what passes behind. */
const PALE: Palette = {
	o: "#14445090",
	w: "#f4fffcd0",
	W: "#c8f0ec68",
	g: "#90fff058",
	G: "#90fff02c",
};

/** The effects of the Skeleton Mage. */
export const SKELETON_MAGE_EFFECTS: StyleEffects = {
	/** A third of a turn, after which each bone is where the next one was. Its place is the feet of whoever it guards. */
	"catacombs/bone-shield": animate(
		{ width: 36, height: 32, anchor: [18, 26], frames: 8, rate: 12, loops: true },
		PALE,
		(effect, frame) => {
			let place = (turn: number): [number, number] => {
				let [x, y] = around(turn, 14, 0.36);
				return [x, y - 12];
			};
			for (let index of [0, 1, 2]) {
				let turn = (index + frame / 8) / 3;
				let isBefore = Math.sin(turn * Math.PI * 2) >= 0;
				let trail = [0.13, 0.09, 0.05].map((back) => place(turn - back));
				effect.mark(limb(trail, 0.3, 1, isBefore ? "g" : "G"));
				let [x, y] = place(turn);
				let [ahead, below] = place(turn + 0.01);
				let slope = Math.atan2(below - y, ahead - x) / (Math.PI * 2);
				let bone = smallBone([x, y], slope, isBefore ? 2.4 : 1.8, isBefore ? "w" : "W");
				if (isBefore) effect.draw(...bone);
				else effect.mark(...bone);
			}
		},
	),
};
