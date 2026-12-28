/**
 * The pages of the journal: everything the character read or heard about the one who went before and
 * about the dungeon, in the order it waits on the way down, and the strata to be ready for.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Progress } from "~/app/services/game/types";
import type {
	FragmentId,
	NewStyleId,
	Stratum,
	TruthId,
	WorldProgress,
} from "~/app/services/game/world/types";

import { wornBy } from "~/app/services/game/styles/index";
import { floorOf } from "~/app/services/game/world/story";
import { nextStratum, stratumOf, styleSpan } from "~/app/services/game/world/strata";
import { FRAGMENTS, TRUTHS } from "~/app/services/game/world/types";

/** Something found, and the floor it was on; null for what the town tells. */
export interface FoundPage {
	id: FragmentId;
	floor: number | null;
}

/** What the journal holds. */
export interface Journal {
	found: FoundPage[];
	/** What the Guild told, from the first thing to the last. */
	told: ReadonlyArray<TruthId>;
	/** How many of each there are in the whole game. */
	all: { found: number; told: number };
}

/** The journal of a playthrough; one from before the strata has an empty one. */
export function journalOf(world: WorldProgress | undefined): Journal {
	let { fragments = [], truths = [] } = world?.story ?? {};
	return {
		found: FRAGMENTS.filter((id) => fragments.includes(id)).map((id) => ({
			id,
			floor: floorOf(id),
		})),
		told: TRUTHS.filter((id) => truths.includes(id)),
		all: { found: FRAGMENTS.length, told: TRUTHS.length },
	};
}

/**
 * The strata the character has to be ready for: the one of the deepest floor reached and the one that
 * comes after it. Empty before the first trip down, when nobody has told them anything.
 */
export function strataAhead(seed: number, { deepest, world }: Progress): Stratum[] {
	if (deepest === 0) return [];
	return [stratumOf(seed, deepest, world), nextStratum(seed, deepest, world)];
}

/** A style the character has to be ready for, and the three floors it covers. */
export interface StyleAhead {
	style: NewStyleId;
	from: number;
	to: number;
}

/** The styles to be ready for: the one of the deepest floor reached and the next, when they wear one. */
export function stylesAhead(seed: number, { deepest, world }: Progress): StyleAhead[] {
	if (deepest === 0) return [];
	let { to } = styleSpan(deepest);
	return [deepest, to + 1].flatMap((floor) => {
		let style = wornBy(stratumOf(seed, floor, world));
		return style === null ? [] : [{ style, ...styleSpan(floor) }];
	});
}
