/**
 * The families the pages of the wiki belong to, each with its color. A family is also a category, named in
 * English on every page, and the list of pages a reader finds beside each of its pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { KindredId } from "~/app/services/game/bestiary/families";
import type { StratumId } from "~/app/services/game/world/types";

import { STRATA } from "~/app/services/game/world/types";

import { WORDS } from "./words";

/** The families that are not of enemies. */
export const FAMILIES = {
	combat: { category: "Combat", color: "#e0705c" },
	conditions: { category: "Conditions", color: "#b48ae0" },
	weapons: { category: "Weapons", color: "#c8ccd8" },
	equipment: { category: "Equipment", color: "#c89a6a" },
	loot: { category: "Loot", color: "#6cc4e8" },
	magic: { category: "Magic", color: "#8f9cf0" },
	character: { category: "Character", color: "#e8a0b8" },
	gods: { category: "Gods", color: "#f0d070" },
	places: { category: "Places", color: "#8fbf6a" },
	town: { category: "Town", color: "#d8b078" },
	people: { category: "Characters", color: "#e6b89c" },
	story: { category: "Story", color: "#a99be0" },
	items: { category: "Items", color: "#7fc8b0" },
	guides: { category: "Guides", color: "#9ec46a" },
} as const;

/** One of those families. */
export type FamilyId = keyof typeof FAMILIES;

/** The category of every enemy. */
export const ENEMIES = "Enemies";

/** The category of each role. */
export const ROLE_CATEGORIES = {
	rusher: "Rushers",
	shooter: "Shooters",
	armored: "Armored",
	swarm: "Swarms",
	ambusher: "Ambushers",
	caller: "Callers",
	wanderer: "Wanderers",
	guardian: "Guardians",
	boss: "Bosses",
	king: "Kings",
	lord: "Lords of the elements",
} as const;

/** The category of each family the bestiary keeps together. */
export const KINDRED_CATEGORIES: Readonly<Record<KindredId, string>> = {
	dragons: "Dragons",
	elementals: "Elementals",
	slimes: "Slimes",
	undead: "Undead",
	ghosts: "Ghosts",
	golems: "Golems",
	goblins: "Goblins",
	orcs: "Orcs",
};

/** The category of everyone who lives in a stratum and is of no family. */
export function stratumCategory(stratum: StratumId): string {
	return WORDS.en.game.story.strata[stratum].name;
}

/** What names a category in the words of the wiki. */
export type CategoryId =
	| FamilyId
	| StratumId
	| KindredId
	| "enemies"
	| keyof typeof ROLE_CATEGORIES;

/** The name every category has on the pages, by its id. */
export const CATEGORIES: Readonly<Record<CategoryId, string>> = {
	enemies: ENEMIES,
	...ROLE_CATEGORIES,
	...KINDRED_CATEGORIES,
	...(Object.fromEntries(STRATA.map((id) => [id, stratumCategory(id)])) as Record<
		StratumId,
		string
	>),
	...(Object.fromEntries(
		Object.entries(FAMILIES).map(([id, { category }]) => [id, category]),
	) as Record<FamilyId, string>),
};
