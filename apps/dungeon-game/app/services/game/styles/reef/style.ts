/**
 * The groups that wait in the nest of the Hydra and the poisoned pools it puts in its rooms.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { defineStyle } from "../style";

import type { Pools } from "./pools";

import { layPools, POOLS } from "./pools";

/** The style, as the generator of the floors reads it. */
export const REEF = defineStyle<Pools>({
	id: "reef",
	parties: [
		{ from: 1, species: ["hydra-spawn"] },
		{ from: 1, species: ["puffer", "puffer"] },
		{ from: 1, species: ["triton"] },
		{ from: 2, species: ["puffer", "puffer", "puffer"] },
		{ from: 2, species: ["triton", "crab"] },
		{ from: 2, species: ["hydra-spawn", "eel"] },
		{ from: 2, species: ["siren", "puffer", "puffer"] },
		{ from: 3, species: ["hydra-spawn", "hydra-spawn"] },
		{ from: 3, species: ["triton", "drowned"] },
		{ from: 3, species: ["triton", "hydra-spawn", "puffer"] },
		{ from: 1, species: ["common-hydra"], after: "ruins" },
		{ from: 3, species: ["common-hydra", "hydra-spawn"], after: "ruins" },
	],
	numbers: POOLS,
	lay: layPools,
});
