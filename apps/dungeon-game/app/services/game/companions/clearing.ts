/**
 * Keeping out of the way of the character's own shots, for whoever walks with them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Teammate } from "../allies/state";
import type { Game } from "../engine";

import { walk } from "../allies/walking";
import { FACINGS } from "../combat";
import { isShooting } from "../weapons/moves";

/** How far ahead of an aiming character, and how far to each side, their shot goes by. */
const LINE = { far: 150, half: 9 } as const;

/** Steps to a side of where the character aims a weapon or a spell. Answers whether they had to. */
export function clearLine(game: Game, ally: Teammate, seconds: number): boolean {
	let { hero, magic } = game;
	let isDrawing = hero.action.kind === "charge" && isShooting(hero.action.weapon);
	if (!isDrawing && magic.aimed === null) return false;
	let way = magic.aimed?.direction ?? hero.aim ?? FACINGS[hero.facing];
	let [x, y] = [ally.x - hero.x, ally.y - hero.y];
	let ahead = x * way.x + y * way.y;
	let off = x * -way.y + y * way.x;
	if (ahead < 0 || ahead > LINE.far || Math.abs(off) > LINE.half) return false;
	let side = off >= 0 ? 1 : -1;
	walk(game, ally, { x: -way.y * side, y: way.x * side }, ally.form.speed, seconds);
	return true;
}
