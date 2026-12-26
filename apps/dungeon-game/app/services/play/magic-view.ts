/**
 * What the page shows of the spells known, in the few values a button or a slot changes with: which
 * spell it is, whether it can be cast now, and how far its cooldown or its chant has come.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "~/app/services/game/allies/kinds/index";
import type { Game } from "~/app/services/game/engine";
import type { Magic } from "~/app/services/game/magic/magic";
import type { MagicProgress } from "~/app/services/game/magic/progress";
import type { SpellId } from "~/app/services/game/magic/spells";

import { allyToSend } from "~/app/services/game/allies/orders";
import { CHARGE_STEPS } from "~/resources/art/touch";

/** A spell as its button shows it. */
export interface SpellView {
	spell: SpellId;
	/** Whether it has rested and there is mana for it. */
	ready: boolean;
	/** How much of its chant or of its wait has passed, from 0 to 1 by steps; null outside of both. */
	ring: number | null;
	/** Whether its button sends the ally it called, which needs neither mana nor a wait. */
	sends: boolean;
}

/** Whether any spell is known, which brings the mana and the slots to the screen. */
export function hasSpells({ slots }: MagicProgress): boolean {
	return slots.some((slot) => slot !== null);
}

/** How far a slot's chant or wait has come, or null when it has neither. */
function ringOf({ chant }: Magic, slot: number, cooling: number): number | null {
	if (chant?.slot === slot) return Math.min(1, chant.time / chant.length);
	return cooling === 0 ? null : 1 - cooling;
}

/** The ally the button of each slot would send now, with null for the ones that cast. */
export function sendsOf(game: Game): (AllyKind | null)[] {
	return game.magic.progress.slots.map((_, slot) => allyToSend(game, slot)?.kind ?? null);
}

/** The spell of each slot as its button shows it, with null for the free ones. */
export function spellsOf(game: Game): (SpellView | null)[] {
	let { magic } = game;
	let sent = sendsOf(game);
	return magic.progress.slots.map((_, slot) => {
		let status = magic.status(slot);
		if (status === null) return null;
		let { affordable, cooling, known } = status;
		if (sent[slot] !== null) return { spell: known.spell, ready: true, ring: null, sends: true };
		let ring = ringOf(magic, slot, cooling);
		return {
			spell: known.spell,
			ready: affordable && cooling === 0,
			ring: ring === null ? null : Math.floor(ring * CHARGE_STEPS) / CHARGE_STEPS,
			sends: false,
		};
	});
}
