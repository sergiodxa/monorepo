/**
 * The texts of lightning in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Lightning",
	spells: {
		spark: {
			name: "Spark",
			about: "Cheap and very quick, with a short reach.",
			effects: { stun: "It stuns for a moment.", multiply: "Three sparks leave at once." },
		},
		"chain-lightning": {
			name: "Chain Lightning",
			about: "Lightning that jumps from one foe to the next.",
			effects: {
				stun: "It stuns.",
				reach: "It reaches more foes.",
				mana: "Each foe it reaches gives you mana.",
			},
		},
		storm: {
			name: "Storm",
			about: "Lightning falls on the foes in the room for a while.",
			effects: {
				stun: "It stuns.",
				push: "It pushes.",
				area: "It leaves the floor charged.",
				multiply: "Twice as much lightning falls.",
			},
		},
		"thunder-elemental": {
			name: "Thunder Elemental",
			about: "Calls a being of thunder, very fast and frail, that leaps from foe to foe.",
			effects: {
				stun: "Its blows stun now and then.",
				bounce: "It leaps to more foes.",
				endure: "It takes more hits.",
				area: "Each blow hits everyone around it.",
			},
		},
	},
	send: {
		"thunder-elemental": "Send your being of thunder at a foe",
	},
};
