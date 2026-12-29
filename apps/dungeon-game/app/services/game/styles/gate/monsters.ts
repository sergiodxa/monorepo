/**
 * The monsters of the Gate of Demons, each declared in a file of its own beside this one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { GATE_SPECIES } from "./species";

import { CERBERUS } from "./cerberus";
import { GREATER_DEMON } from "./greater-demon";
import { LIVE_BOMB } from "./live-bomb";
import { SUCCUBUS } from "./succubus";

/** What each monster of the style is. */
export const GATE_MONSTERS = {
	"live-bomb": LIVE_BOMB,
	succubus: SUCCUBUS,
	"greater-demon": GREATER_DEMON,
	cerberus: CERBERUS,
} as const satisfies Record<(typeof GATE_SPECIES)[number], Monster>;
