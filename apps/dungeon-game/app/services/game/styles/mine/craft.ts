/**
 * What the Abandoned Mine does step by step: its detail, and whatever its monsters do that no other one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCraft } from "../craft";

import { haunt } from "../../foes/haunting";
import { strikeWithDetail } from "../detail";

import type { Rails } from "./rails";

import { CART, cartAt } from "./rails";

/** Whom each cart has already run over, by its rails, for as long as its pass lasts. */
const RUN_OVER = new WeakMap<Rails, { pass: number; struck: Set<object> }>();

/** What the style does. */
export const MINE_CRAFT: StyleCraft<Rails> = {
	/** Runs the cart, which hits everybody on its way once on each pass and takes them along with it. */
	step(game, { laid, to }) {
		let cart = cartAt(laid, to);
		if (cart.kind !== "running") return;
		let run = RUN_OVER.get(laid);
		if (run?.pass !== cart.pass) run = { pass: cart.pass, struck: new Set() };
		RUN_OVER.set(laid, run);
		let { at, way } = cart;
		let { struck } = run;
		let direction = laid.along === "x" ? { x: way, y: 0 } : { x: 0, y: way };
		let reached = strikeWithDetail(
			game,
			{
				damage: "blunt",
				direction,
				power: CART.power,
				strong: true,
				effects: { drag: -CART.drag, push: 1, stun: 0.5 },
			},
			(one) =>
				!struck.has(one) &&
				Math.abs(one.x - at.x) <= CART.half + 3 &&
				Math.abs(one.y - at.y) <= CART.half,
		);
		for (let one of reached) struck.add(one);
	},
	monsters: {
		"ghost-miner": {
			/** Goes on foot to somebody close who stands far from every wall, where no wall would bring him nearer. */
			step(game, foe) {
				haunt(game, foe, "haunt");
				return false;
			},
		},
	},
};
