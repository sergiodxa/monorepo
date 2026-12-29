/**
 * The names of the golems besides the one of stone, and of their attacks, in Rioplatense Spanish.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackTexts } from "../texts";

export default {
	attacks: {
		"mud-slap": "Manotazo",
		"mud-clod": "Terrón de barro",
		"iron-fists": "Puños de hierro",
		steam: "Vapor",
		rivets: "Remaches",
		"crystal-spikes": "Púas",
		"crystal-rays": "Rayos",
	},
	species: {
		"mud-golem": { one: "gólem de barro", many: "gólems de barro", gender: "m" },
		"iron-golem": { one: "gólem de hierro", many: "gólems de hierro", gender: "m" },
		"crystal-golem": { one: "gólem de cristal", many: "gólems de cristal", gender: "m" },
	},
} satisfies PackTexts<"golems">;
