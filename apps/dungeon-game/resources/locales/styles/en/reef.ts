/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The nest of the Hydra",
	note: "Do not step in the green pools, however much of a hurry you are in.",
	wound: "a pool of poison",
	attacks: {
		"three-bites": "Three bites",
		spines: "Burst of spines",
		trident: "Trident",
		"tail-slap": "Tail slap",
	},
	species: {
		"hydra-spawn": { one: "hydra spawn", many: "hydra spawn", gender: "f" },
		puffer: { one: "pufferfish", many: "pufferfish", gender: "m" },
		triton: { one: "triton", many: "tritons", gender: "m" },
	},
} satisfies StyleTexts<"reef">;
