/**
 * What a style of floors has to say in each language, so a text missing for one of its monsters fails to
 * compile.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { BRONZE_SPECIES } from "~/app/services/game/styles/bronze/species";
import type { CAVES_SPECIES } from "~/app/services/game/styles/caves/species";
import type { CRYPT_SPECIES } from "~/app/services/game/styles/crypt/species";
import type { LABYRINTH_SPECIES } from "~/app/services/game/styles/labyrinth/species";
import type { LAIR_SPECIES } from "~/app/services/game/styles/lair/species";
import type { LOOM_SPECIES } from "~/app/services/game/styles/loom/species";
import type { MARSH_SPECIES } from "~/app/services/game/styles/marsh/species";
import type { MINE_SPECIES } from "~/app/services/game/styles/mine/species";
import type { REEF_SPECIES } from "~/app/services/game/styles/reef/species";
import type { RIVERS_SPECIES } from "~/app/services/game/styles/rivers/species";
import type { TEMPLE_SPECIES } from "~/app/services/game/styles/temple/species";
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
	caves: (typeof CAVES_SPECIES)[number];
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
