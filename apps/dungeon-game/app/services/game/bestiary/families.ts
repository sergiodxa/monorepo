/**
 * The families the bestiary keeps together wherever they live, such as the dragons, the slimes or the undead. Each
 * has its own order, so a player finds a color, an element or a trade in the same place every time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { FoeSpecies } from "../types";

import { BOSS_OF } from "../foes/bosses";
import { NAMED_DRAGONS } from "../foes/named-dragons";
import { LORDS } from "../lords/kinds";
import { lordOf } from "../lords/lords";
import { DRAGON_COLORS } from "../styles/dragons/colors";
import { SLIME_OF } from "../styles/slimes/groups";
import { TIAMAT_HEADS } from "../tiamat/kinds";
import { LAIR_STYLE, STRATA, STYLES_OF } from "../world/types";

/** The families, in the order they are listed. */
export const KINDRED = [
	"dragons",
	"elementals",
	"slimes",
	"undead",
	"ghosts",
	"golems",
	"goblins",
	"orcs",
] as const;

/** One of the families. */
export type KindredId = (typeof KINDRED)[number];

/**
 * The families with a list of their own, whoever rules them last. Everyone who got up after dying is with the
 * undead, skeletons first, except the ones without a body, who are with the ghosts.
 */
const PEOPLES = {
	undead: [
		"skeleton",
		"archer",
		"guard",
		"skeleton-lancer",
		"skeleton-mage",
		"zombie",
		"ghoul",
		"crawling-hand",
		"drowned",
		"mummy",
		"fallen",
		"wight",
		"frozen-knight",
		"empty-armor",
		"headless-rider",
		"vampire",
		"lich",
		"wight-king",
	],
	ghosts: ["ghost-miner", "castaway", "smith-shade", "cinder-ghost", "ghost-knight", "banshee"],
	golems: ["golem", "mud-golem", "iron-golem", "crystal-golem"],
	goblins: [
		"goblin",
		"goblin-archer",
		"goblin-lancer",
		"goblin-shield",
		"goblin-mage",
		"goblin-king",
	],
	orcs: ["orc", "orc-crossbow", "orc-lancer", "orc-warrior", "orc-mage", "orc-king"],
} as const satisfies Partial<Record<KindredId, ReadonlyArray<FoeSpecies>>>;

/**
 * The slimes: the common one, the one of each place in the order of the places, those of the Abyss, the golden one
 * that may turn up on any floor, and their king. The strata change places in each playthrough and the list stays.
 */
function slimesInOrder(): FoeSpecies[] {
	let places = STRATA.flatMap((id) => STYLES_OF[id].map((style) => SLIME_OF[style]));
	return ["slime", ...places, SLIME_OF.abyss, SLIME_OF[LAIR_STYLE], "golden-slime", "slime-king"];
}

/**
 * Who is in a family, in order. Dragons go from the young to the grown by color, then the ones with a name,
 * Fafnir and the heads of Tiamat last; the elementals go in the order of their lords, who come after them;
 * every other family goes from the common to the rare, with its king last.
 */
export function kindredOf(id: KindredId): FoeSpecies[] {
	if (id === "elementals") return [...LORDS.map((lord) => lordOf(lord)!.servant), ...LORDS];
	if (id === "slimes") return slimesInOrder();
	if (id !== "dragons") return [...PEOPLES[id]];
	return [
		...DRAGON_COLORS.map((color) => `${color}-whelp` as const),
		...DRAGON_COLORS.map((color) => `${color}-dragon` as const),
		...NAMED_DRAGONS,
		BOSS_OF.abyss,
		...TIAMAT_HEADS,
	];
}

/** The family of a kind, or null for one listed by its place. */
export function kindredWith(species: FoeSpecies): KindredId | null {
	return KINDRED.find((id) => kindredOf(id).includes(species)) ?? null;
}
