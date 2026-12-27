/**
 * The silk a Weaver puts on another foe: who has some and how much of it is left. It holds while she stands, stops
 * every blow, and an edge or fire opens it at once.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../combat";
import type { Game } from "../../engine";
import type { Foe } from "../../types";

import { companyOf } from "../../foes/state";

/** The blows it takes to tear silk with something that neither cuts nor burns. */
export const SILK = { holds: 3 } as const;

/** The silk on a foe. */
interface Silk {
	by: Foe;
	left: number;
}

/** The silk of every foe that has some. */
const WRAPPED = new WeakMap<Foe, Silk>();

/** How much of its silk a foe has left, from 1 to 0; silk whose Weaver has fallen is gone. */
export function silkOn(game: Game, foe: Foe): number {
	let silk = WRAPPED.get(foe);
	if (silk === undefined || !game.room.foes.includes(silk.by)) return 0;
	return foe.burning > 0 ? 0 : silk.left / SILK.holds;
}

/** The nearest foe a Weaver can wrap: one of her company with no silk on it. */
export function unwrapped(game: Game, weaver: Foe): Foe | null {
	let bare = companyOf(game, weaver).filter(
		(foe) => foe.species !== "weaver" && silkOn(game, foe) === 0 && foe.burning <= 0,
	);
	let farFrom = ({ x, y }: Foe) => Math.hypot(x - weaver.x, y - weaver.y);
	return bare.sort((one, other) => farFrom(one) - farFrom(other))[0] ?? null;
}

/** Wraps a foe in silk. */
export function wrap(foe: Foe, by: Foe): void {
	WRAPPED.set(foe, { by, left: SILK.holds });
}

/** What a blow does to a foe that may be wrapped: it is spent on the silk while there is some. */
export function guardWithSilk(game: Game, foe: Foe, hit: Hit): Hit | null {
	let silk = WRAPPED.get(foe);
	if (silk === undefined || silkOn(game, foe) === 0) return hit;
	silk.left -= hit.damage === "slash" || hit.damage === "fire" ? SILK.holds : 1;
	if (silk.left > 0) return null;
	WRAPPED.delete(foe);
	game.emit("shattered", foe);
	return null;
}
