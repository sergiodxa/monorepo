/**
 * What the elementals do besides their attacks: the cold around the one of ice, the breath of the one of air, the wake of
 * water and of dark that two of them leave, and the fire that outlives the last.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../../engine";
import type { MarkKind } from "../../foes/mind";
import type { Foe } from "../../types";
import type { StyleCraft } from "../craft";

import { sicken } from "../../ailing";
import { directionTo } from "../../combat";
import { mindOf } from "../../foes/mind";
import { powerOf } from "../../foes/state";
import { blowOf } from "../../last-blow";
import { move } from "../../movement";
import { eased } from "../../named/named";
import { groundAt } from "../../world/conditions";
import { leave } from "../../world/leavings";

import { DRAFT } from "./wild-air";
import { LAST_BLAZE } from "./wild-fire";
import { COLD } from "./wild-ice";
import { GLOOM } from "./wild-shadow";
import { WAKE } from "./wild-water";

/** The elementals that were out of sight at the last step. */
const UNDER = new WeakSet<Foe>();

/** Whether a foe has come back from a dive in this step. */
function hasSurfaced(foe: Foe): boolean {
	let isUnder = mindOf(foe).hidden;
	let hasRisen = !isUnder && UNDER.has(foe);
	if (isUnder) UNDER.add(foe);
	else UNDER.delete(foe);
	return hasRisen;
}

/** Draws the character toward an elemental of air as it breathes in. */
function breatheIn({ hero, room }: Game, foe: Foe, seconds: number): void {
	let { action } = foe;
	if (action.kind !== "windup" || action.move !== "gale") return;
	let far = Math.hypot(foe.x - hero.x, foe.y - hero.y);
	if (far > DRAFT.reach || far < 14 || hero.action.kind === "fallen") return;
	let way = directionTo(hero, foe);
	move(room, hero, {
		x: way.x * DRAFT.pulls * seconds,
		y: way.y * DRAFT.pulls * seconds,
	});
}

/** Leaves a fire about to burst where an elemental of fire fell. */
function blaze(game: Game, foe: Foe): void {
	let { burn, foes, lands, power, radius } = LAST_BLAZE;
	let kind: MarkKind = "burst";
	(game.room.bursts ??= []).push({
		x: foe.x,
		y: foe.y,
		kind,
		radius,
		time: 0,
		lands,
		lasts: 0,
		power: powerOf(foe) * power,
		effects: { burn },
		tied: false,
		follows: false,
		by: blowOf(game.room, foe),
		foes,
		damage: "fire",
	});
}

/** What each one does. */
export const ELEMENTALS_CRAFT: StyleCraft = {
	monsters: {
		"wild-fire": {
			/** Bursts a moment after it falls, on whoever stayed near, foes too. */
			fall: blaze,
		},
		"wild-ice": {
			/** Slows the character while they stand in its cold. */
			step(game, foe) {
				let { hero } = game;
				let isNear = Math.hypot(hero.x - foe.x, hero.y - foe.y) < COLD.reach;
				if (isNear) sicken(hero, eased(game, { slow: COLD.slow }));
				return false;
			},
		},
		"wild-air": {
			/** Draws the character in before it blows. */
			step(game, foe, seconds) {
				breatheIn(game, foe, seconds);
				return false;
			},
		},
		"wild-water": {
			/** Leaves a puddle where it comes up, and goes faster over any water. */
			step(game, foe) {
				if (hasSurfaced(foe)) {
					leave(game.room, {
						kind: "puddle",
						x: foe.x,
						y: foe.y,
						radius: WAKE.radius,
						lasts: WAKE.lasts,
					});
				}
				mindOf(foe).haste = groundAt(game.room, foe) === "~" ? WAKE.wet : 1;
				return false;
			},
		},
		"wild-shadow": {
			/** Leaves some of the dark it came through. */
			step(game, foe) {
				if (hasSurfaced(foe)) leave(game.room, { ...GLOOM, kind: "shade", x: foe.x, y: foe.y });
				return false;
			},
		},
	},
};
