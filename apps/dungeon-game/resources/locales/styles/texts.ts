/**
 * What a style of floors has to say in each language, so a text missing for one of its monsters fails to
 * compile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { AERIE_SPECIES } from "~/app/services/game/styles/aerie/species";
import type { BRONZE_SPECIES } from "~/app/services/game/styles/bronze/species";
import type { BURROW_SPECIES } from "~/app/services/game/styles/burrow/species";
import type { CASTLE_SPECIES } from "~/app/services/game/styles/castle/species";
import type { CATACOMBS_SPECIES } from "~/app/services/game/styles/catacombs/species";
import type { CAVES_SPECIES } from "~/app/services/game/styles/caves/species";
import type { CRYPT_SPECIES } from "~/app/services/game/styles/crypt/species";
import type { DRAGONS_SPECIES } from "~/app/services/game/styles/dragons/species";
import type { ELEMENTALS_SPECIES } from "~/app/services/game/styles/elementals/species";
import type { FORTRESS_SPECIES } from "~/app/services/game/styles/fortress/species";
import type { GARDEN_SPECIES } from "~/app/services/game/styles/garden/species";
import type { GATE_SPECIES } from "~/app/services/game/styles/gate/species";
import type { GHOSTS_SPECIES } from "~/app/services/game/styles/ghosts/species";
import type { GOLEMS_SPECIES } from "~/app/services/game/styles/golems/species";
import type { LABYRINTH_SPECIES } from "~/app/services/game/styles/labyrinth/species";
import type { LAIR_SPECIES } from "~/app/services/game/styles/lair/species";
import type { LOOM_SPECIES } from "~/app/services/game/styles/loom/species";
import type { MARSH_SPECIES } from "~/app/services/game/styles/marsh/species";
import type { MINE_SPECIES } from "~/app/services/game/styles/mine/species";
import type { MOUNTAIN_SPECIES } from "~/app/services/game/styles/mountain/species";
import type { REEF_SPECIES } from "~/app/services/game/styles/reef/species";
import type { RIVERS_SPECIES } from "~/app/services/game/styles/rivers/species";
import type { SERPENTS_SPECIES } from "~/app/services/game/styles/serpents/species";
import type { SLIMES_SPECIES } from "~/app/services/game/styles/slimes/species";
import type { SWAMP_SPECIES } from "~/app/services/game/styles/swamp/species";
import type { TEMPLE_SPECIES } from "~/app/services/game/styles/temple/species";
import type { TRADES_SPECIES } from "~/app/services/game/styles/trades/species";
import type { WILD_SPECIES } from "~/app/services/game/styles/wild/species";
import type { NewStyleId } from "~/app/services/game/world/types";

/** The monsters of each style, and of each stratum or place with some of its own outside them. */
interface SpeciesOf {
	mine: (typeof MINE_SPECIES)[number];
	labyrinth: (typeof LABYRINTH_SPECIES)[number];
	marsh: (typeof MARSH_SPECIES)[number];
	loom: (typeof LOOM_SPECIES)[number];
	temple: (typeof TEMPLE_SPECIES)[number];
	reef: (typeof REEF_SPECIES)[number];
	rivers: (typeof RIVERS_SPECIES)[number];
	bronze: (typeof BRONZE_SPECIES)[number];
	crypt: (typeof CRYPT_SPECIES)[number];
	lair: (typeof LAIR_SPECIES)[number];
	mountain: (typeof MOUNTAIN_SPECIES)[number];
	castle: (typeof CASTLE_SPECIES)[number];
	gate: (typeof GATE_SPECIES)[number];
	fortress: (typeof FORTRESS_SPECIES)[number];
	serpents: (typeof SERPENTS_SPECIES)[number];
	swamp: (typeof SWAMP_SPECIES)[number];
	aerie: (typeof AERIE_SPECIES)[number];
	garden: (typeof GARDEN_SPECIES)[number];
	catacombs: (typeof CATACOMBS_SPECIES)[number];
	burrow: (typeof BURROW_SPECIES)[number];
	dragons: (typeof DRAGONS_SPECIES)[number];
	caves: (typeof CAVES_SPECIES)[number];
	slimes: (typeof SLIMES_SPECIES)[number];
	elementals: (typeof ELEMENTALS_SPECIES)[number];
	golems: (typeof GOLEMS_SPECIES)[number];
	ghosts: (typeof GHOSTS_SPECIES)[number];
	trades: (typeof TRADES_SPECIES)[number];
	wild: (typeof WILD_SPECIES)[number];
}

/** The texts of a group of monsters that came without a style of its own. */
export interface PackTexts<Id extends keyof SpeciesOf> {
	/** The name of each attack of its monsters, by the id its move has, which no other monster of the game may use. */
	attacks: Readonly<Record<string, string>>;
	/** Each monster, alone and in a group, with its gender where the language has one. */
	species: Record<SpeciesOf[Id], { one: string; many: string; gender: "f" | "m" | "n" }>;
}

/** The texts of a style. */
export interface StyleTexts<Id extends NewStyleId> extends PackTexts<Id> {
	/** The name shown on coming into one of its floors. */
	name: string;
	/** What somebody who has been there says of it, which tells about its detail. */
	note: string;
	/** What its detail is called after the words "fell to". */
	wound: string;
}
