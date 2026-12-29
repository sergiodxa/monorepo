/**
 * The texts of the Oni Mountain: its name, what is said of it, what its detail is called when it wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Oni Mountain",
	note: "Hit the drum from far away, and let them be the ones who fly.",
	wound: "a war drum",
	attacks: {
		"oni-club": "Iron club",
		"oni-leap": "Jump",
		"werewolf-claw": "Claws",
		"werewolf-claw-again": "Second claw",
		"werewolf-pounce": "Pounce",
		"werewolf-howl": "Howl",
		"tail-flames": "Tail flames",
		"wendigo-rush": "Hungry run",
		"troll-stomp": "Stomp",
		"drag-arm": "Long arm",
	},
	species: {
		oni: { one: "oni", many: "oni", gender: "m" },
		werewolf: { one: "werewolf", many: "werewolves", gender: "m" },
		"two-tailed-cat": { one: "two-tailed cat", many: "two-tailed cats", gender: "m" },
		wendigo: { one: "wendigo", many: "wendigos", gender: "m" },
		troll: { one: "troll", many: "trolls", gender: "m" },
	},
} satisfies StyleTexts<"mountain">;
