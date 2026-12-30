/**
 * What the texts of the wiki may ask for, so one can name a number of the engine or a word of the game without
 * copying it: `{{fight.STAMINA.full}}`, `{{percent fight.COMBO.bonus}}`, `{{table skills}}`.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { textFiller } from "@sdxc/wiki";

import type { Language } from "~/app/services/play/language";

import * as company from "~/app/services/game/allies/balance";
import { ALLIES } from "~/app/services/game/allies/kinds/index";
import * as fight from "~/app/services/game/balance";
import { BESTIARY } from "~/app/services/game/bestiary/balance";
import * as companions from "~/app/services/game/companions/balance";
import * as economy from "~/app/services/game/economy/balance";
import * as growth from "~/app/services/game/growth/balance";
import * as others from "~/app/services/game/guildmates/others/balance";
import * as hordes from "~/app/services/game/hordes/balance";
import * as kings from "~/app/services/game/kings/balance";
import * as life from "~/app/services/game/life/balance";
import * as lords from "~/app/services/game/lords/balance";
import * as magic from "~/app/services/game/magic/balance";
import { SHAPES } from "~/app/services/game/magic/branches/index";
import * as mounts from "~/app/services/game/mounts/balance";
import * as neighborhood from "~/app/services/game/neighborhood/balance";
import * as requests from "~/app/services/game/requests/balance";
import { RIVALS } from "~/app/services/game/rivals/balance";
import * as sets from "~/app/services/game/sets/balance";
import { STYLES } from "~/app/services/game/styles/index";
import * as monsters from "~/app/services/game/styles/numbers";
import * as tiamat from "~/app/services/game/tiamat/balance";
import { VETERANS } from "~/app/services/game/veterans/balance";
import { AILMENTS } from "~/app/services/game/weapons/effects";
import { HEAVY, MOVES, SHOTS } from "~/app/services/game/weapons/moves";
import { HITS, NOISE } from "~/app/services/game/weapons/noise";
import * as world from "~/app/services/game/world/balance";
import { NEW_STYLES } from "~/app/services/game/world/types";

import { FACTS } from "./facts";
import { TABLES } from "./tables";
import { WORDS } from "./words";

/** What a text can name: the engine's own numbers by where they are, and those worked out from them. */
const NUMBERS = {
	fight,
	economy,
	growth,
	hordes,
	kings,
	sets,
	lords,
	tiamat,
	magic: { ...magic, ...SHAPES },
	allies: { ...company, ALLIES },
	bestiary: BESTIARY,
	companions,
	life,
	others,
	rivals: RIVALS,
	veterans: VETERANS,
	neighborhood,
	requests,
	mounts,
	world,
	weapons: { AILMENTS, HEAVY, HITS, MOVES, NOISE, SHOTS },
	styles: Object.fromEntries(NEW_STYLES.map((id) => [id, STYLES[id].numbers ?? {}])),
	monsters,
	facts: FACTS,
};

/** Everything a text of the wiki may ask for, filled in its language. */
export const filled = textFiller({
	numbers: NUMBERS,
	names: { en: WORDS.en.game, es: WORDS.es.game },
	tables: Object.fromEntries(
		Object.entries(TABLES).map(([id, table]) => [
			id,
			(language) => table({ words: WORDS[language as Language], language: language as Language }),
		]),
	),
});
