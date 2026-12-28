/**
 * The texts of metal in English: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Metal",
	spells: {
		nail: {
			name: "Nail",
			about: "A quick shot that ignores half of a foe's armor.",
			effects: {
				pierce: "It goes through foes.",
				multiply: "Three nails leave at once.",
			},
		},
		chains: {
			name: "Chains",
			about:
				"A hook that catches a foe and drags it to you. It hurts bosses, but it does not move them.",
			effects: {
				reach: "It reaches further.",
				stun: "It stuns whoever it catches.",
				multiply: "Three chains leave, and each one catches a foe.",
			},
		},
		magnet: {
			name: "Magnet",
			about:
				"Draws foes and their shots to one spot, and then closes on them. Bosses stay where they are.",
			effects: {
				reach: "It reaches further.",
				slow: "It slows.",
				stun: "It stuns as it closes.",
				multiply: "It closes twice.",
			},
		},
		"iron-beast": {
			name: "Iron Beast",
			about: "Calls a beast that charges in a straight line and hits everybody in its way.",
			effects: {
				push: "It throws foes back.",
				endure: "It has more life.",
				stun: "It stuns.",
				multiply: "It charges twice in a row.",
			},
		},
	},
	send: {
		"iron-beast": "Send your iron beast at a foe",
	},
};
