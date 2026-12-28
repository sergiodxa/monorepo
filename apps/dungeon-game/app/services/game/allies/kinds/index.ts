/**
 * Every ally a spell can call. Its order is the one the reports and the tables keep, so a new ally goes at
 * the end.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { SpellId } from "../../magic/spells";
import type { AllyData } from "../ally";

import { AIR_ELEMENTAL } from "./air-elemental";
import { ARCHER } from "./archer";
import { BEAR } from "./bear";
import { CASTOR } from "./castor";
import { CYCLOPS } from "./cyclops";
import { DECOY } from "./decoy";
import { DOUBLE } from "./double";
import { ENERGY_SPIRIT } from "./energy-spirit";
import { FIRE_ELEMENTAL } from "./fire-elemental";
import { GIANT_SPIDER } from "./giant-spider";
import { GOLEM } from "./golem";
import { HAWK } from "./hawk";
import { ICE_ELEMENTAL } from "./ice-elemental";
import { IRON_BEAST } from "./iron-beast";
import { LIGHT_ELEMENTAL } from "./light-elemental";
import { LIVING_ARMOR } from "./living-armor";
import { LLAMA } from "./llama";
import { MAGE } from "./mage";
import { MARBLE_WARRIOR } from "./marble-warrior";
import { RAISED } from "./raised";
import { SHADOW } from "./shadow";
import { STAG } from "./stag";
import { STANDARD_BEARER } from "./standard-bearer";
import { THUNDER_ELEMENTAL } from "./thunder-elemental";
import { VALKYRIE } from "./valkyrie";
import { WARRIOR } from "./warrior";
import { WINGED_MESSENGER } from "./winged-messenger";
import { WOLF } from "./wolf";

/** The allies by name. */
export const ALLIES = {
	warrior: WARRIOR,
	archer: ARCHER,
	mage: MAGE,
	golem: GOLEM,
	"fire-elemental": FIRE_ELEMENTAL,
	"ice-elemental": ICE_ELEMENTAL,
	"thunder-elemental": THUNDER_ELEMENTAL,
	"air-elemental": AIR_ELEMENTAL,
	"light-elemental": LIGHT_ELEMENTAL,
	shadow: SHADOW,
	raised: RAISED,
	wolf: WOLF,
	hawk: HAWK,
	bear: BEAR,
	stag: STAG,
	valkyrie: VALKYRIE,
	decoy: DECOY,
	double: DOUBLE,
	"living-armor": LIVING_ARMOR,
	cyclops: CYCLOPS,
	"giant-spider": GIANT_SPIDER,
	"winged-messenger": WINGED_MESSENGER,
	"standard-bearer": STANDARD_BEARER,
	"marble-warrior": MARBLE_WARRIOR,
	castor: CASTOR,
	llama: LLAMA,
	"energy-spirit": ENERGY_SPIRIT,
	"iron-beast": IRON_BEAST,
} as const satisfies Readonly<Record<string, AllyData>>;

/** One of the allies. */
export type AllyKind = keyof typeof ALLIES;

/** The names of the allies, in the same order. */
export const ALLY_KINDS = Object.keys(ALLIES) as unknown as readonly [AllyKind, ...AllyKind[]];

/** The ally a spell calls, or null for a spell that calls nobody. */
export function calledBy(spell: SpellId): AllyKind | null {
	return ALLY_KINDS.find((kind) => ALLIES[kind].spell === spell) ?? null;
}

/** Whether calling an ally sends another one away: the same one, or any elemental for an elemental. */
export function takesPlaceOf(kind: AllyKind, other: AllyKind): boolean {
	return kind === other || (ALLIES[kind].isElemental && ALLIES[other].isElemental);
}
