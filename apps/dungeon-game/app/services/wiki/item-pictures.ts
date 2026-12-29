/**
 * The pictures of what a character carries, casts and prays to, and of the people they meet, painted from
 * the drawings of the game, by the name their address has. Each page that is about one of them shows it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Drawing } from "~/resources/art/item";
import type { Pixels } from "~/resources/art/sprite";

import { SPELL_ELEMENTS, SPELLS } from "~/app/services/game/magic/spells";
import { FOCUS_KINDS, GODS, WEAPON_KINDS } from "~/app/services/game/types";
import { drawPortrait } from "~/resources/art/creatures/portraits";
import { fistIcon } from "~/resources/art/gear";
import { GLOW_ICON } from "~/resources/art/glow";
import { GOD_STATUES } from "~/resources/art/gods";
import { BAG, BED, CAMPFIRE_1, PASSAGE } from "~/resources/art/item";
import { CHESTS } from "~/resources/art/loot";
import { focusIcon, LOOT_ICONS, weaponIcon, wearIcon } from "~/resources/art/loot-icons";
import { PERSON_IDS, personFrames, personPalette } from "~/resources/art/people";
import { PIECE_ICONS } from "~/resources/art/pieces/icons";
import { SET_ICONS } from "~/resources/art/pieces/sets";
import { BRANCH_EMBLEMS } from "~/resources/art/spells/emblems";
import { SPELL_ICONS } from "~/resources/art/spells/looks/index";
import { TROPHY_ICONS } from "~/resources/art/trophies";

import { paintLayers } from "./paint";

/** The drawings by their names; every weapon is the steel one, and every spell, branch and god has its own. */
const DRAWINGS: ReadonlyMap<string, Drawing> = new Map<string, Drawing>([
	...Object.entries(LOOT_ICONS),
	...WEAPON_KINDS.map((kind) => [kind, weaponIcon(kind, "steel")] as const),
	...FOCUS_KINDS.map((kind) => [kind, focusIcon(kind, "steel")] as const),
	...SPELLS.map((spell) => [spell, SPELL_ICONS[spell]] as const),
	...GODS.map((god) => [god, GOD_STATUES[god]] as const),
	...SPELL_ELEMENTS.map((branch) => [`branch-${branch}`, BRANCH_EMBLEMS[branch]] as const),
	["fists", fistIcon("tan")],
	["armor", wearIcon("body", "steel")],
	["armor-leather", wearIcon("body", "leather")],
	["armor-iron", wearIcon("body", "iron")],
	["armor-orichalcum", wearIcon("body", "orichalcum")],
	["headband", wearIcon("head", "steel")],
	["boots", wearIcon("feet", "steel")],
	["bed", BED],
	["lost-bag", BAG],
	["campfire", CAMPFIRE_1],
	["passage", PASSAGE],
	["glow", GLOW_ICON],
	...Object.entries(TROPHY_ICONS),
	...Object.entries(PIECE_ICONS),
	...Object.entries(SET_ICONS),
	["open-chest", CHESTS.open],
	["chest", CHESTS.closed],
	...PERSON_IDS.map(
		(id) =>
			[`person-${id}`, { grid: personFrames(id).down[0]!, palette: personPalette(id) }] as const,
	),
	["forerunner", drawPortrait("forerunner", "rest")],
]);

/** The names of every picture. */
export const ITEM_PICTURES: ReadonlyArray<string> = [...DRAWINGS.keys()];

/** Paints a picture by its name, or answers null for a name without one. */
export function drawItem(name: string): Pixels | null {
	let drawing = DRAWINGS.get(name);
	return drawing === undefined ? null : paintLayers([{ ...drawing, x: 0, y: 0 }]);
}
