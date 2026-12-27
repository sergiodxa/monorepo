/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The lair of the wolf",
	note: "Deep snow swallows your steps. Come at them from behind.",
	wound: "the snow of the lair",
	attacks: {
		"berserk-axe": "Axe",
		"berserk-again": "Backswing",
		"giant-stomp": "Stomp",
		"giant-block": "Block of ice",
		"raven-dive": "Dive",
	},
	species: {
		berserker: { one: "berserker", many: "berserkers", gender: "m" },
		"ice-giant": { one: "ice giant", many: "ice giants", gender: "m" },
		raven: { one: "raven", many: "ravens", gender: "m" },
	},
} satisfies StyleTexts<"lair">;
