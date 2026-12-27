/**
 * What the nest of the Hydra does step by step: its pools poison whoever stands in them, the character and their
 * enemies alike. Those who were born there live in them as at home.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleCraft } from "../craft";

import { sicken } from "../../ailing";
import { flies } from "../../foes/flight";
import { mindOf } from "../../foes/mind";
import { isAwake } from "../../foes/state";
import { eased } from "../../named/named";

import type { Pools } from "./pools";

import { isPoisoned, POOLS } from "./pools";
import { REEF_SPECIES } from "./species";

/** Those the poison does nothing to: they hatched in it. */
const NATIVES: ReadonlySet<string> = new Set([...REEF_SPECIES, "hydra"]);

/** What the style does. */
export const REEF_CRAFT: StyleCraft<Pools> = {
	/** Poisons whoever is in a pool for as long as they are and a moment more; one who waits asleep is let be. */
	step(game, { laid }) {
		let { hero, room } = game;
		if (isPoisoned(laid, hero) && hero.action.kind !== "fallen") {
			if (hero.poisoned <= 0) game.emit("spores", hero);
			sicken(hero, eased(game, { poison: POOLS.poison }));
		}
		for (let foe of room.foes) {
			let isSafe = NATIVES.has(foe.species) || flies(foe.species) || mindOf(foe).hidden;
			if (isSafe || !isAwake(foe) || !isPoisoned(laid, foe)) continue;
			foe.poisoned = Math.max(foe.poisoned, POOLS.foes);
		}
	},
};
