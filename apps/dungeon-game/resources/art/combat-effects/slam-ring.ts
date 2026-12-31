/**
 * The ring of a slam, in four frames.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { Sprite } from "@sdxc/pixel-art/sprite";

import { plot } from "./plot";

/** The colors of the dust it raises. */
const DUST = { default: { white: "#ffffff", sand: "#f0dcb0", earth: "#b09878" } } as const;

/** The ring at a step, as wide as its radius. */
function ring(radius: number, step: 0 | 1 | 2 | 3) {
	return plot(80, 48, DUST, (x, y) => {
		let far = Math.hypot(x, y * 1.7);
		let turn = Math.floor(((Math.atan2(y * 1.7, x) + Math.PI) / Math.PI) * 14);
		let thick = [8, 9, 7, 3.5][step]!;
		let ragged = radius + (step === 0 ? 0 : ((turn * 7) % 3) - 1);
		if (far > ragged || far < ragged - thick) return null;
		if (step > 1 && turn % (step === 2 ? 4 : 2) === 0) return null;
		if (step === 3) return "earth";
		if (far > ragged - 2) return step === 0 ? "sand" : "earth";
		return far > ragged - thick / 2 - 1 ? "white" : "sand";
	});
}

/** The ring as it widens over the floor and breaks into dust. Its middle is the blow. */
export const SLAM_RING = new Sprite({
	frames: { opens: ring(10, 0), widens: ring(20, 1), breaks: ring(30, 2), settles: ring(38, 3) },
});
