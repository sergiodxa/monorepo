/**
 * Where the ones with a trade wait, in groups put together from trades: somebody with a shield ahead, somebody with a spear
 * beside them, and who shoots or casts behind.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Party, Stratum, StratumId, StyleId } from "../../world/types";

/**
 * The groups of each place whose people have trades. The first places of a stratum have none, since who waits on its
 * first three floors never changes.
 */
const TRADES_OF: Readonly<Partial<Record<StyleId, ReadonlyArray<Party>>>> = {
	burrow: [
		{ from: 4, species: ["goblin-lancer"] },
		{ from: 5, species: ["goblin-shield", "goblin-mage"] },
	],
	catacombs: [
		{ from: 4, species: ["skeleton-lancer"] },
		{ from: 5, species: ["guard", "skeleton-lancer", "skeleton-mage"] },
	],
	mine: [
		{ from: 4, species: ["goblin-shield", "goblin-lancer"] },
		{ from: 5, species: ["goblin-shield", "goblin-lancer", "goblin-archer"] },
	],
	labyrinth: [{ from: 4, species: ["skeleton-lancer", "archer"] }],
	fortress: [
		{ from: 4, species: ["orc-warrior"] },
		{ from: 4, species: ["orc-lancer"] },
		{ from: 5, species: ["orc", "orc-mage"] },
		{ from: 6, species: ["orc", "orc-lancer", "orc-crossbow"] },
	],
	gate: [{ from: 5, species: ["orc-warrior", "orc-mage"] }],
};

/** The groups of the Abyss while the rules of the stratum of a people hold there: a shield, a spear and a mage of each. */
const DEEP: Readonly<Partial<Record<StratumId, ReadonlyArray<Party>>>> = {
	caves: [
		{ from: 1, species: ["guard", "skeleton-lancer", "skeleton-mage"] },
		{ from: 1, species: ["goblin-shield", "goblin-lancer", "goblin-mage"] },
	],
	forge: [
		{ from: 1, species: ["orc", "orc-lancer", "orc-mage"] },
		{ from: 1, species: ["orc-warrior", "orc-warrior"] },
	],
};

/** The groups by trade of a floor by its style, with the floor of the stratum they are first met on. */
export function tradesOn({
	id,
	rules,
	style,
}: Pick<Stratum, "id" | "rules" | "style">): ReadonlyArray<Party> {
	return id === "abyss" ? rules.flatMap((rule) => DEEP[rule] ?? []) : (TRADES_OF[style] ?? []);
}
