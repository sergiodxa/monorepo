/**
 * What the wild elemental of air does with whatever the character shoots near it: it bends around it while it hovers, and
 * goes straight while it breathes in to blow or rests from it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Arrow, Foe } from "../../types";

import { isUnseen } from "../../foes/state";

import { DRAFT } from "./wild-air";

/** The shots a wild elemental of air has already bent, each once. */
const BENT = new WeakSet<Arrow>();

/** Whether the wind around a foe holds: only while it hovers awake, so a shot from afar can always wake it. */
export function isWindy({ action, species }: Pick<Foe, "action" | "species">): boolean {
	return species === "wild-air" && action.kind === "hunt";
}

/** Bends a shot of the character that comes at a wild elemental of air, once. */
export function bendAround(game: Game, arrow: Arrow): void {
	if (BENT.has(arrow)) return;
	let { velocity, x, y } = arrow;
	let foe = game.room.foes.find((one) => {
		let [dx, dy] = [one.x - x, one.y - 4 - y];
		if (!isWindy(one) || isUnseen(one)) return false;
		return Math.hypot(dx, dy) <= DRAFT.turns && dx * velocity.x + dy * velocity.y > 0;
	});
	if (foe === undefined) return;
	BENT.add(arrow);
	let side = velocity.x * (foe.y - 4 - y) - velocity.y * (foe.x - x) > 0 ? -1 : 1;
	let [cos, sin] = [Math.cos(DRAFT.aside), Math.sin(DRAFT.aside) * side];
	arrow.velocity = {
		x: velocity.x * cos - velocity.y * sin,
		y: velocity.x * sin + velocity.y * cos,
	};
	game.emit("ally-turned", { x, y }, { ally: "air-elemental" });
}
