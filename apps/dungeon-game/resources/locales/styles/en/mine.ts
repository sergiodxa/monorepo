/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Abandoned Mine",
	note: "If the rail hums, step off it. The cart stops for nobody.",
	wound: "a runaway cart",
	attacks: {
		haunt: "Out of the wall",
		pick: "Pick",
		tunnel: "Tunnel",
		powder: "Lit charge",
		shove: "Shield push",
		chop: "Chop",
		"drag-arm": "Long arm",
		"troll-stomp": "Stomp",
	},
	species: {
		"rock-worm": { one: "rock worm", many: "rock worms", gender: "m" },
		muki: { one: "muki", many: "mukis", gender: "m" },
		"ghost-miner": { one: "ghost miner", many: "ghost miners", gender: "m" },
		orc: { one: "orc", many: "orcs", gender: "m" },
		troll: { one: "troll", many: "trolls", gender: "m" },
	},
} satisfies StyleTexts<"mine">;
