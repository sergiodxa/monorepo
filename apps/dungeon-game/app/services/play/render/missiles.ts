/**
 * What a weapon lets go, in the air: an arrow, a stone or a disc in its metal. The character, their double,
 * a companion and a foe let go the same things, so each looks alike whoever it came from.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Vector } from "~/app/services/game/types";
import type { Shooting } from "~/app/services/game/weapons/moves";
import type { Picture } from "~/resources/art/sprite";
import type { Metal } from "~/resources/art/weapons";

import { sizeOf } from "~/resources/art/sprite";

import type { Brush, Scene } from "./scene";

import { hold } from "./brush";

/** What was let go of a weapon, and how: a strong one leaves a light behind it. */
interface Missile extends Vector {
	turn: number;
	weapon: Shooting;
	metal: Metal;
	isStrong?: boolean;
	/** The drawing of its own a disc may have, and how many times larger it flies. */
	own?: Picture | null;
	size?: number;
}

/** Draws an arrow along its way, or a stone or a disc turning on itself. */
export function drawMissile(
	brush: Brush,
	{ artwork, time }: Pick<Scene, "artwork" | "time">,
	{ isStrong = false, metal, own = null, size = 1, turn, weapon, x, y }: Missile,
): void {
	let { arms, strikes } = artwork;
	let grip = { x, y: y - 4, turn };
	if (isStrong)
		hold(brush, strikes.trail[Math.floor(time * 14) % 2]!, { ...grip, from: [15, 1.25] });
	if (weapon === "bow") return hold(brush, arms.arrows[metal], { ...grip, from: [9, 2.5] });
	let spins = weapon === "chakram";
	let picture = spins
		? (own ?? arms.weapons.chakram[metal])
		: arms.stones[metal][isStrong ? "heavy" : "quick"];
	let half = sizeOf(picture).width / 2;
	let { context } = brush;
	context.save();
	context.translate(grip.x, grip.y);
	context.scale(size, size);
	hold(brush, picture, { x: 0, y: 0, turn: time * (spins ? 20 : 12), from: [half, half] });
	context.restore();
}
