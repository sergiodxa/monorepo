/**
 * How each ally looks: its figure, what it holds, its face for the status and the color of its orders.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AllyKind } from "~/app/services/game/allies/kinds/index";

import type { AllyLook } from "./look";

import { AIR_ELEMENTAL_LOOK } from "./air-elemental";
import { ARCHER_LOOK } from "./archer";
import { BEAR_LOOK } from "./bear";
import { CASTOR_LOOK } from "./castor";
import { CYCLOPS_LOOK } from "./cyclops";
import { DECOY_LOOK } from "./decoy";
import { DOUBLE_LOOK } from "./double";
import { ENERGY_SPIRIT_LOOK } from "./energy-spirit";
import { FIRE_ELEMENTAL_LOOK } from "./fire-elemental";
import { GIANT_SPIDER_LOOK } from "./giant-spider";
import { GOLEM_LOOK } from "./golem";
import { HAWK_LOOK } from "./hawk";
import { ICE_ELEMENTAL_LOOK } from "./ice-elemental";
import { IRON_BEAST_LOOK } from "./iron-beast";
import { LIGHT_ELEMENTAL_LOOK } from "./light-elemental";
import { LIVING_ARMOR_LOOK } from "./living-armor";
import { LLAMA_LOOK } from "./llama";
import { MAGE_LOOK } from "./mage";
import { MARBLE_WARRIOR_LOOK } from "./marble-warrior";
import { RAISED_LOOK } from "./raised";
import { SHADOW_LOOK } from "./shadow";
import { STAG_LOOK } from "./stag";
import { STANDARD_BEARER_LOOK } from "./standard-bearer";
import { THUNDER_ELEMENTAL_LOOK } from "./thunder-elemental";
import { VALKYRIE_LOOK } from "./valkyrie";
import { WARRIOR_LOOK } from "./warrior";
import { WINGED_MESSENGER_LOOK } from "./winged-messenger";
import { WOLF_LOOK } from "./wolf";

/** The allies by name. */
export const ALLY_LOOKS = {
	warrior: WARRIOR_LOOK,
	archer: ARCHER_LOOK,
	mage: MAGE_LOOK,
	golem: GOLEM_LOOK,
	"fire-elemental": FIRE_ELEMENTAL_LOOK,
	"ice-elemental": ICE_ELEMENTAL_LOOK,
	"thunder-elemental": THUNDER_ELEMENTAL_LOOK,
	"air-elemental": AIR_ELEMENTAL_LOOK,
	"light-elemental": LIGHT_ELEMENTAL_LOOK,
	shadow: SHADOW_LOOK,
	raised: RAISED_LOOK,
	wolf: WOLF_LOOK,
	hawk: HAWK_LOOK,
	bear: BEAR_LOOK,
	stag: STAG_LOOK,
	valkyrie: VALKYRIE_LOOK,
	decoy: DECOY_LOOK,
	double: DOUBLE_LOOK,
	"living-armor": LIVING_ARMOR_LOOK,
	cyclops: CYCLOPS_LOOK,
	"giant-spider": GIANT_SPIDER_LOOK,
	"winged-messenger": WINGED_MESSENGER_LOOK,
	"standard-bearer": STANDARD_BEARER_LOOK,
	"marble-warrior": MARBLE_WARRIOR_LOOK,
	castor: CASTOR_LOOK,
	llama: LLAMA_LOOK,
	"energy-spirit": ENERGY_SPIRIT_LOOK,
	"iron-beast": IRON_BEAST_LOOK,
} as const satisfies { readonly [Kind in AllyKind]: AllyLook };

/** The names of what an ally carries; none for one that carries nothing. */
export type HeldBy<Kind extends AllyKind> = (typeof ALLY_LOOKS)[Kind] extends {
	held: Readonly<Record<infer Name extends string, unknown>>;
}
	? Name
	: never;
