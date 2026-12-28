/**
 * The texts of energy in English: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Energy",
	spells: {
		"energy-orb": {
			name: "Energy Orb",
			about: "An orb that flies after its foe. No foe is weak to energy, and none resists it.",
			effects: {
				bounce: "It goes on to another foe.",
				multiply: "Three orbs leave at once.",
			},
		},
		"energy-beam": {
			name: "Energy Beam",
			about:
				"Hold the button for a beam that goes through every foe in its way. It spends mana for as long as it lasts.",
			effects: {
				reach: "The beam is wider.",
				mana: "Each hit gives a little mana back.",
				bounce: "It bounces off a wall.",
			},
		},
		overflow: {
			name: "Overflow",
			about: "A burst around you. The more mana you have left, the harder it hits.",
			effects: {
				push: "It throws foes back.",
				reach: "It reaches further.",
				stun: "It stuns.",
				multiply: "A second wave follows the first.",
			},
		},
		"energy-spirit": {
			name: "Energy Spirit",
			about: "Calls a being that shoots without rest. Its hits give you a little mana.",
			effects: {
				chase: "Its shots fly after foes.",
				mana: "It gives more mana.",
				multiply: "It shoots twice at once.",
				pierce: "Its shots go through a foe and reach the one behind.",
			},
		},
	},
	send: {
		"energy-spirit": "Send your being of energy at a foe",
	},
};
