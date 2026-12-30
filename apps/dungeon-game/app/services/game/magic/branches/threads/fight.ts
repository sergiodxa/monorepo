/**
 * What the threads do in the middle of a fight: they pass the wounds of a tied foe to the others, and leave
 * silk under what the spider wraps.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Hit } from "../../../combat";
import type { Game } from "../../../engine";
import type { Harm } from "../../../growth/types";
import type { Foe, Vector } from "../../../types";
import type { Cast } from "../../field";
import type { SpellEffect } from "../../spells";

import { isLeftToHero } from "../../../growth/missions";
import { hurt } from "../../../strikes";
import { openZone } from "../../craft";

import { FATES, SILK } from "./balance";

/** The hits somebody else lands, which leave alone whoever a mission keeps for the character. */
const OF_OTHERS: ReadonlySet<Harm> = new Set(["ally", "companion", "other"] as const);

/**
 * Passes a share of a wound to every foe tied to the one that took it. What a thread takes counts as the
 * character's, and what the threads do by themselves goes no further, so a wound is shared once.
 */
export function shareFate(
	game: Game,
	foe: Foe,
	{ damage, power }: Pick<Hit, "damage" | "power">,
	{ bite, harm, spell }: { bite: number; harm: Harm; spell?: string | undefined },
): void {
	if (spell === "tied-fates" || bite <= 0) return;
	for (let { cast, kind, next, time } of game.magic.field.zones) {
		if (kind !== "fates" || !next.has(foe.id)) continue;
		for (let other of game.room.foes.slice()) {
			let ready = next.get(other.id);
			if (other === foe || ready === undefined || time < ready) continue;
			if (OF_OTHERS.has(harm) && isLeftToHero(game, other)) continue;
			next.set(other.id, time + FATES.every);
			let hit: Hit = {
				power,
				direction: { x: 0, y: 0 },
				...(damage === undefined ? {} : { damage }),
			};
			hurt(game, other, hit, 0, {
				bite: bite * FATES.share,
				harm: "spell",
				spell: cast.spell,
				...(cast.number === undefined ? {} : { cast: cast.number }),
			});
		}
	}
}

/** Leaves silk on the floor under a foe, or keeps alive the one already there. */
export function leaveSilk({ magic: { field } }: Pick<Game, "magic">, { x, y }: Vector): void {
	let known = field.zones.find(
		(zone) => zone.kind === "silk" && Math.hypot(zone.x - x, zone.y - y) < SILK.radius / 2,
	);
	if (known !== undefined) {
		known.length = known.time + SILK.time;
		return;
	}
	let cast: Cast = {
		spell: "giant-spider",
		power: 0,
		effects: new Set<SpellEffect>(),
		reached: new Set(),
	};
	openZone(
		{ cast, field },
		{ kind: "silk", x, y, radius: SILK.radius, length: SILK.time, every: 0 },
	);
}
