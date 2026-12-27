/**
 * The texts of a style of floors: its name, what is said of it, what its detail is called when it
 * wounds, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "The Loom",
	note: "The webs hold your feet. Cut them or burn them before a fight.",
	wound: "the webs of the Loom",
	attacks: {
		"brood-drop": "Drop",
		"brood-nip": "Nip",
		"mantis-stance": "Waiting stance",
		"mantis-scythe": "Scythe",
		"mantis-cross": "First crossed cut",
		"mantis-return": "Second crossed cut",
		"weaver-cocoon": "Silk cocoon",
		"weaver-thread": "Sticky thread",
	},
	species: {
		spiderling: { one: "spiderling", many: "spiderlings", gender: "f" },
		mantis: { one: "mantis", many: "mantises", gender: "f" },
		weaver: { one: "weaver", many: "weavers", gender: "f" },
	},
} satisfies StyleTexts<"loom">;
