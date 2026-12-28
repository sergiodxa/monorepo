/**
 * What each slime is as a monster, for the lists that go by species.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Monster } from "../monster";

import type { SlimeSpecies } from "./species";

import { SLIMES } from "./kinds";

/** What each slime is. */
export const SLIMES_MONSTERS = Object.fromEntries(
	Object.entries(SLIMES).map(([species, { monster }]) => [species, monster]),
) as Readonly<Record<SlimeSpecies, Monster>>;
