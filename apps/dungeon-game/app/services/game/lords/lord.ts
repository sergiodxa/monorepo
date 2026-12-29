/**
 * What makes a lord of an element, as one record in a file of its own: how it fights, what it is weak to, who comes
 * when it calls and the grimoire it gives to whoever beats it. The rest of the game reads it from here.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Phase, Species } from "../foes/species";
import type { SpellId } from "../magic/spells";
import type { ELEMENTALS_SPECIES } from "../styles/elementals/species";
import type { Nature } from "../weaknesses";

/** What a lord is. */
export interface Lord {
	/** How it moves and fights, in the numbers of floor 1; its life is that of its bar. */
	species: Species;
	/** What it is weak to and what it resists; its own element does nothing to it. */
	nature: Required<Nature>;
	/** The wild elemental that comes when it calls. */
	servant: (typeof ELEMENTALS_SPECIES)[number];
	/** The spell of the grimoire it leaves the first time it falls, which calls the being of its element. */
	teaches: SpellId;
	/** Whether it never touches the ground, so nothing on the floor reaches it. */
	flies?: boolean;
}

/** What the fights of all of them share: they let whoever comes in look around, and never wait long after. */
const RULE = {
	role: "lord",
	sight: 62,
	patience: { base: 0.45, each: 0 },
} as const satisfies Partial<Species>;

/** A lord from its phases: the first one, the one it goes to at half of its life, and the one it goes to once it has fallen before. */
export function lordly(
	numbers: Pick<Species, "grace" | "life" | "power" | "protection" | "stratum"> & Partial<Species>,
	phases: readonly [Phase, Phase, Phase],
): Species {
	let [{ manner, moves, speed }] = phases;
	return { ...RULE, ...numbers, manner, moves, speed, phases };
}

/** What every call of theirs shares: a warning long enough to reach them, and a rest that leaves them open. */
export const SUMMONS = {
	kind: "call",
	windup: 0.8,
	time: 0.8,
	rest: 1.6,
	cost: 12,
	range: { from: 0, to: 700 },
	blind: true,
	crowd: 3,
	cooldown: 12,
} as const;

/** Anywhere in the room, with the pillars in between or not. */
export const ANYWHERE = { range: { from: 0, to: 400 }, blind: true } as const;
