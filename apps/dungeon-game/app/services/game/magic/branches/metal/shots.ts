/**
 * What a magnet does with the shots of foes: they turn to its middle as they pass, and it swallows them there.
 * Shots are the engine's, so it asks for each one as it flies.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../../engine";
import type { Arrow } from "../../../types";

import { directionTo } from "../../../combat";

import { MAGNET } from "./balance";

/**
 * Turns a shot of a foe toward the magnet it flies through for a step, and answers whether it is still in the
 * air. One that was sent back at the foes goes on as it was.
 */
export function drawShot({ magic }: Pick<Game, "magic">, arrow: Arrow, seconds: number): boolean {
	if (arrow.returned || arrow.turned !== undefined) return true;
	let magnet = magic.field.zones.find(
		({ kind, radius, x, y }) =>
			(kind === "magnet" || kind === "clamp") && Math.hypot(x - arrow.x, y - 4 - arrow.y) <= radius,
	);
	if (magnet === undefined) return true;
	let middle = { x: magnet.x, y: magnet.y - 4 };
	if (Math.hypot(middle.x - arrow.x, middle.y - arrow.y) <= MAGNET.swallows) return false;
	let { velocity } = arrow;
	let way = directionTo(arrow, middle);
	let now = Math.atan2(velocity.y, velocity.x);
	let off = Math.atan2(way.y, way.x) - now;
	off = Math.atan2(Math.sin(off), Math.cos(off));
	let most = MAGNET.bends * seconds;
	let angle = now + Math.max(-most, Math.min(most, off));
	let speed = Math.hypot(velocity.x, velocity.y);
	arrow.velocity = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
	return true;
}
