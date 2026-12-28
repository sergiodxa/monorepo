/**
 * What the Abandoned Mine does step by step: its detail, and whatever its monsters do that no other one does.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { Foe, Vector } from "../../types";
import type { StyleCraft } from "../craft";

import { quarryOf } from "../../allies/state";
import { FACINGS } from "../../combat";
import { mindOf } from "../../foes/mind";
import { fullLifeOf } from "../../foes/state";
import { isInSight } from "../../world/geometry";
import { strikeWithDetail } from "../detail";

import type { Rails } from "./rails";

import { STAYS_OUT } from "./ghost-miner";
import { CART, cartAt } from "./rails";
import { HEALING } from "./troll";

/** Whom each cart has already run over, by its rails, for as long as its pass lasts. */
const RUN_OVER = new WeakMap<Rails, { pass: number; struck: Set<object> }>();

/** How long each troll has gone without a hit, and the life it had then. */
const UNHIT = new WeakMap<Foe, { life: number; since: number }>();

/** Gives a troll back some of its wounds and of its hide; a shield already broken stays broken. */
function mend(foe: Foe, seconds: number): void {
	let hide = HEALING.hide * seconds;
	foe.life = Math.min(fullLifeOf(foe), foe.life + HEALING.wounds * seconds);
	foe.armor.condition = Math.min(1, foe.armor.condition + hide);
	if (foe.shield !== null && foe.shield > 0) foe.shield = Math.min(1, foe.shield + hide);
}

/** Whether a wall is near enough to somebody for the miner to reach them as he comes out of it. */
function isByWall(game: Game, { x, y }: Vector): boolean {
	return Object.values(FACINGS).some((way) => {
		let far = { x: x + way.x * STAYS_OUT.wall, y: y + way.y * STAYS_OUT.wall };
		return !isInSight(game.room, { x, y }, far);
	});
}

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
		troll: {
			/** Closes its wounds and its hide while nobody hits it, unless it burns. */
			step(_game, foe, seconds) {
				let { life, since } = UNHIT.get(foe) ?? { life: foe.life, since: 0 };
				let isHurt = foe.life < life || foe.action.kind === "stagger" || foe.burning > 0;
				let next = isHurt ? 0 : since + seconds;
				if (next >= HEALING.after) mend(foe, seconds);
				UNHIT.set(foe, { life: foe.life, since: next });
				return false;
			},
		},
		"ghost-miner": {
			/** Goes on foot to somebody close who stands far from every wall, where no wall would bring him nearer. */
			step(game, foe) {
				let quarry = quarryOf(game, foe);
				let { cooldowns, hidden } = mindOf(foe);
				let far = Math.hypot(quarry.x - foe.x, quarry.y - foe.y);
				if (hidden || foe.action.kind !== "hunt" || far > STAYS_OUT.near) return false;
				if (!isByWall(game, quarry))
					cooldowns.set("haunt", Math.max(cooldowns.get("haunt") ?? 0, STAYS_OUT.waits));
				return false;
			},
		},
	},
};
