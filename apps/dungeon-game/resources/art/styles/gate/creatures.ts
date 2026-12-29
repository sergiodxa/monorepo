/**
 * How the monsters of the Gate of Demons look.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { GATE_SPECIES } from "~/app/services/game/styles/gate/species";

import type { StyleCreature } from "../look";

import { CERBERUS } from "./cerberus";
import { GREATER_DEMON } from "./greater-demon";
import { LIVE_BOMB } from "./live-bomb";
import { SUCCUBUS } from "./succubus";

/** The monsters by species. */
export const GATE_CREATURES = {
	"live-bomb": LIVE_BOMB,
	succubus: SUCCUBUS,
	"greater-demon": GREATER_DEMON,
	cerberus: CERBERUS,
} as const satisfies Record<(typeof GATE_SPECIES)[number], StyleCreature>;
