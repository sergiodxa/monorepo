/**
 * The texts of runes in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Runes",
	spells: {
		"blast-rune": {
			name: "Blast Rune",
			about:
				"Throws a rune on the floor. It bursts under a foe in a moment, or waits for one to step on it.",
			effects: {
				push: "Its burst throws foes back.",
				reach: "Its burst reaches further, and rolling leaves a small rune.",
			},
		},
		"binding-rune": {
			name: "Binding Rune",
			about: "Throws a rune that hurts and chains whoever is on it, or steps there later.",
			effects: {
				slow: "Foes leave its chains slowed.",
				reach: "Chains foes further away, and rolling leaves a small rune.",
				explode: "Its chains burst as they break.",
			},
		},
		"runic-circle": {
			name: "Runic Circle",
			about: "Draws a ring of runes around you that hurts and throws out whoever is inside.",
			effects: {
				slow: "Slows foes.",
				reach: "The ring is wider, and rolling leaves a small rune.",
				stun: "Stuns with its first touch.",
				explode: "The ring bursts as it ends.",
			},
		},
		valkyrie: {
			name: "Valkyrie",
			about:
				"Calls a warrior of Odin who leaps at foes with her spear, writes runes that slow, and heals you once when you are about to fall.",
			effects: {
				pierce: "Her leap goes through every foe on the way.",
				endure: "Takes more hits, and rolling leaves a small rune.",
				multiply: "Leaps twice in a row.",
				explode: "Her runes burst as they go out.",
			},
		},
	},
	send: {
		valkyrie: "Send your valkyrie at a foe",
	},
};
