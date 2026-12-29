/**
 * What spells cost with the pieces in use: some free ones, and stamina in the place of the mana that runs
 * short. The magic asks here for every price, so the bar of the spells always shows the one that will be paid.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Game } from "../engine";
import type { Purse } from "../magic/magic";
import type { SpellId } from "../magic/spells";
import type { Room } from "../types";

import { STAMINA } from "../balance";
import { SPELLBOOK } from "../magic/spells";

import { featsOf, isGreatSpell } from "./feats";
import { powerWith } from "./using";

/** The rooms where a spell was already cast; a new trip finds new rooms. */
const CAST_IN = new WeakSet<Room>();

/** Whether the next spell costs nothing. */
function isFree({ hero, progress, room }: Game, spell: SpellId): boolean {
	let { gear } = progress;
	let every = powerWith(gear, "freeCast");
	if (every !== null && ((hero.casts ?? 0) + 1) % every === 0) return true;
	if (powerWith(gear, "freeFirst") === true && !CAST_IN.has(room)) return true;
	return featsOf(hero).flowing > 0 && SPELLBOOK[spell].rank === "basic";
}

/** The prices of the spells of a game. */
export function purseOf(game: Game): Purse {
	return {
		priceOf: (spell, mana) => (isFree(game, spell) ? 0 : mana),
		get lends() {
			let each = powerWith(game.progress.gear, "staminaForMana");
			return each === null ? 0 : game.hero.stamina / each;
		},
		take(mana) {
			let each = powerWith(game.progress.gear, "staminaForMana") ?? 0;
			game.hero.stamina = Math.max(0, game.hero.stamina - mana * each);
			game.hero.breath = STAMINA.delay;
		},
	};
}

/** Notes a spell that has just left, for the ones that come after it. */
export function noteCast(game: Game, spell: SpellId): void {
	let { hero, progress, room } = game;
	CAST_IN.add(room);
	if (powerWith(progress.gear, "freeCast") !== null) hero.casts = (hero.casts ?? 0) + 1;
	let flows = powerWith(progress.gear, "flows");
	if (flows !== null && isGreatSpell(spell)) featsOf(hero).flowing = flows;
}
