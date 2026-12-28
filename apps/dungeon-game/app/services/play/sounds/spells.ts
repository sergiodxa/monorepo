/**
 * The sounds of magic: those of the spells of every branch, and the ones any spell shares.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BranchOf } from "~/app/services/game/magic/branches/index";
import type { SpellElement, SpellId } from "~/app/services/game/magic/spells";

import type { Recipe } from "./recipe";

import { body } from "./branches/body";
import { darkness } from "./branches/darkness";
import { earth } from "./branches/earth";
import { energy } from "./branches/energy";
import { fire } from "./branches/fire";
import { forge } from "./branches/forge";
import { ice } from "./branches/ice";
import { illusion } from "./branches/illusion";
import { light } from "./branches/light";
import { lightning } from "./branches/lightning";
import { metal } from "./branches/metal";
import { nature } from "./branches/nature";
import { necromancy } from "./branches/necromancy";
import { portals } from "./branches/portals";
import { protection } from "./branches/protection";
import { runes } from "./branches/runes";
import { sound } from "./branches/sound";
import { threads } from "./branches/threads";
import { war } from "./branches/war";
import { water } from "./branches/water";
import { wind } from "./branches/wind";
import { cry, rush } from "./recipe";

/** The moments of a spell that sound. */
type Moment = "cast" | "flight" | "impact";

/** The sounds of the spells of each branch, which has the three of every one of its spells. */
const BRANCHES: {
	readonly [Element in SpellElement]: Readonly<
		Record<
			`${{ [Id in SpellId]: BranchOf<Id> extends Element ? Id : never }[SpellId]}-${Moment}`,
			(variant: number) => Recipe
		>
	>;
} = {
	fire,
	ice,
	lightning,
	wind,
	earth,
	light,
	darkness,
	necromancy,
	nature,
	runes,
	illusion,
	forge,
	water,
	threads,
	portals,
	war,
	protection,
	body,
	sound,
	energy,
	metal,
};

/** The recipes of magic, each given the number of its variant to shift by. */
export const spells = {
	...(Object.assign({}, ...Object.values(BRANCHES)) as Readonly<
		Record<`${SpellId}-${Moment}`, (variant: number) => Recipe>
	>),
	"nature-falls": nature["nature-falls"],
	chant: (v: number): Recipe => ({
		blips: [
			...[50, 53, 57, 60, 62, 65, 69].map((pitch, index) => ({
				instrument: cry({
					attack: 0.09,
					decay: 0.3,
					gain: 0.26 + index * 0.05,
					cutoff: 700 + index * 160,
				}),
				pitch: pitch + v,
				at: index * 0.4,
			})),
			rush(0, { attack: 1.45, decay: 0.15, gain: 0.3, cutoff: 500, opens: 3200, resonance: 0.6 }),
		],
		effects: [{ type: "reverb", size: 0.8, mix: 0.35 }],
		loudness: -13,
	}),
	"no-mana": (v: number): Recipe => ({
		blips: [
			rush(0, { attack: 0.02, decay: 0.16, gain: 0.5, cutoff: 900, opens: -500 }),
			{ instrument: cry({ attack: 0.004, decay: 0.12, gain: 0.4, cutoff: 700 }), pitch: 57 + v },
			{
				instrument: cry({ attack: 0.004, decay: 0.2, gain: 0.35, cutoff: 500, from: 3, time: 0.1 }),
				pitch: 51 + v,
				at: 0.2,
			},
		],
		loudness: -16,
	}),
};
