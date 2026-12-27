/**
 * How the memorial tells what somebody fell to, in the language of the player.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";

import { iife } from "@sdxc/iife";

import type { FoeBlow, LastBlow } from "~/app/services/game/last-blow";

import { isBoss } from "~/app/services/game/foes/bosses";
import { isWanderer } from "~/app/services/game/foes/wanderers";

/**
 * Which of its species a foe was. A boss and whoever wanders are the only ones of theirs, so their name
 * says it all.
 */
function kindOf({ isChampion, rare, species, strong }: FoeBlow) {
	if (isBoss(species) || isWanderer(species)) return "plain";
	if (isChampion) return "champion";
	if (strong && rare) return "strong-rare";
	if (strong) return "strong";
	return rare ? "rare" : "plain";
}

/** What landed the blow, starting with a capital letter. */
export function blowText(t: I18n["t"], blow: LastBlow): string {
	let text = iife(() => {
		if (blow.by === "trap") {
			let { trap } = blow;
			if (trap === "spikes" || trap === "arrows") return t(`story.memorial.traps.${trap}`);
			return t(`styles.${trap}.wound`);
		}
		let one = t(`economy.species.${blow.species}.one`);
		return t(`story.memorial.foe.${kindOf(blow)}`, { one });
	});
	return text.charAt(0).toUpperCase() + text.slice(1);
}
