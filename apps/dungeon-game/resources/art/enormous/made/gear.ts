/**
 * A gear that goes on past the ceiling. One of the enormous things of the dungeon.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Enormous, Relief } from "../shading";

import { grain } from "../../sketch";
import { carve, materialOf, round } from "../shading";

/** A whole turn. */
const TURN = Math.PI * 2;

/** The gear, whose middle is far over the wall: its teeth, its rim and its spokes, by how far from there they are. */
const GEAR = { x: 160, y: -62, teeth: 40, tip: 152, rim: 134, inner: 104, spokes: 14 } as const;

/** Whether a turn of the gear is at one of its spokes, and how far across it, from -1 to 1. */
function spokeAt(angle: number, far: number): number | null {
	let step = TURN / GEAR.spokes;
	let off = (angle / step - Math.round(angle / step)) * step * far;
	return Math.abs(off) < 11 ? off / 11 : null;
}

/** The light of the gear. */
const gearAt: Relief = (x, y) => {
	let [across, down] = [x - GEAR.x, y - GEAR.y];
	let far = Math.hypot(across, down);
	let angle = Math.atan2(across, down);
	let rust = grain(x >> 2, y >> 2, 91) > 0.86 ? 0.12 : 0;
	if (far >= GEAR.rim) {
		let tooth = (angle / TURN) * GEAR.teeth;
		let within = Math.abs(tooth - Math.round(tooth)) * 2;
		let narrow = 0.62 - ((far - GEAR.rim) / (GEAR.tip - GEAR.rim)) * 0.14;
		if (far >= GEAR.tip || within > narrow) return null;
		return (far > GEAR.tip - 4 ? 0.34 : 0.7) - within * 0.25 - rust;
	}
	if (far >= GEAR.inner) {
		let ring = (far - GEAR.inner) / (GEAR.rim - GEAR.inner);
		let bolt = (angle / TURN) * GEAR.teeth * 0.5 + 0.25;
		let off = Math.hypot((bolt - Math.round(bolt)) * 38, (ring - 0.5) * 30);
		if (off < 5) return off > 3.6 ? 0.1 : 0.95;
		if (ring < 0.12 || ring > 0.9) return 0.86 - rust;
		return ring < 0.2 || ring > 0.82 ? 0.2 : 0.54 - rust;
	}
	let spoke = spokeAt(angle, far);
	return spoke === null ? null : round(spoke, 0.9) - 0.1 - rust;
};

/** A gear that goes on past the ceiling. */
export const gear: Enormous = {
	draw: () => carve(10, gearAt),
	palette: materialOf(["#26182a", "#4a2e30", "#744a34", "#a0703e", "#c99a54", "#ecc880"]),
};
