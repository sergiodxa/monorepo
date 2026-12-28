/**
 * What the catacombs do: slabs that raise a ring of ribs, ghouls that follow the smell of wounds, hands that hold on and
 * the bones a skeleton mage lends.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCraft } from "../craft";

import { stepHold, hold, isHolding } from "../../foes/grip";
import { mindOf } from "../../foes/mind";
import { isConfused } from "../../foes/state";
import { figuresOn, strikeWithDetail } from "../detail";

import type { BoneSlabs } from "./bone-slabs";

import { guardWithBones, sendBones, unguarded } from "./bone-shield";
import { BONE_SLABS, slabsOf } from "./bone-slabs";
import { GRASP } from "./crawling-hand";
import { SCENT } from "./ghoul";

/** What the style does. */
export const CATACOMBS_CRAFT: StyleCraft<BoneSlabs> = {
	/** Sets off the slabs under somebody's feet, and raises the ribs of the ones that have rattled long enough. */
	step(game, { laid, seconds }) {
		let known = slabsOf(laid);
		let feet = figuresOn(game);
		for (let [index, slab] of laid.things.entries()) {
			let since = known.get(index);
			if (since === undefined) {
				let isUnder = feet.some(
					({ x, y }) => Math.hypot(x - slab.x, y - slab.y) <= BONE_SLABS.foot,
				);
				if (isUnder) known.set(index, 0);
				continue;
			}
			let next = since + seconds;
			if (next >= BONE_SLABS.again) known.delete(index);
			else known.set(index, next);
			if (since >= BONE_SLABS.rattles || next < BONE_SLABS.rattles) continue;
			strikeWithDetail(
				game,
				{
					damage: "pierce",
					direction: { x: 0, y: 0 },
					power: BONE_SLABS.power,
					effects: { stun: BONE_SLABS.stun },
				},
				({ x, y }) => Math.hypot(x - slab.x, y - slab.y) <= BONE_SLABS.radius,
			);
		}
	},
	/** Sets off the slabs a blow, an arrow or a spell lands on. */
	touch(_game, { laid }, { covers }) {
		let known = slabsOf(laid);
		for (let [index, slab] of laid.things.entries())
			if (!known.has(index) && covers(slab)) known.set(index, 0);
	},
	guard: guardWithBones,
	monsters: {
		ghoul: {
			/** Runs faster the more wounds the character has. */
			step(game, foe) {
				mindOf(foe).haste = 1 + Math.min(SCENT.most, game.hero.wounds * SCENT.each);
				return false;
			},
		},
		"crawling-hand": {
			/** Holds on to the one it has just grabbed. */
			step(game, foe, seconds) {
				let { action } = foe;
				let isOn = action.kind === "charge" && action.struck && game.hero.slowed > 0;
				if (isOn && !isHolding(foe)) hold(foe, GRASP.holds);
				return stepHold(game, foe, { rests: GRASP.rests, seconds });
			},
		},
		"skeleton-mage": {
			/** Sends its bones to the nearest one without them, and keeps them while everybody has some. */
			step(game, foe) {
				let { action } = foe;
				let isSending = action.kind === "act" && action.move === "bone-shield";
				if (!isSending && action.kind !== "hunt") return false;
				let bare = isConfused(foe) ? null : unguarded(game, foe);
				if (action.kind === "act") {
					if (bare !== null && action.time >= action.length) sendBones(bare, foe);
					return false;
				}
				let { cooldowns } = mindOf(foe);
				if (bare === null)
					cooldowns.set("bone-shield", Math.max(cooldowns.get("bone-shield") ?? 0, 0.3));
				return false;
			},
		},
	},
};
