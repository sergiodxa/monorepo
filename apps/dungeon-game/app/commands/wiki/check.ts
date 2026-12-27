/**
 * `wiki check`: broken links, invalid pages and theme problems of the game's wiki, and any enemy,
 * weapon, spell, god or stratum without a page. It reads and changes nothing, and exits 1 when something is an error.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { checkHandler } from "@sdxc/wiki/commands";

import { wiki } from "~/app/initializers/wiki";
import { SPELLS } from "~/app/services/game/magic/spells";
import { GODS, SPECIES, WEAPON_KINDS } from "~/app/services/game/types";
import { STRATA } from "~/app/services/game/world/types";
import { FINISHED } from "~/app/services/wiki/styles";

/** What the engine has that a player looks up by name, so something new asks for its page. */
const IDS = [...SPECIES, ...WEAPON_KINDS, ...SPELLS, ...GODS, ...STRATA, ...FINISHED];

/** Answers {@link checkHandler}'s report over the pages players read. */
export default checkHandler(wiki, { ids: IDS });
