/**
 * The texts of wind in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Wind",
	spells: {
		gust: {
			name: "Gust",
			about: "A blade of wind that cuts and pushes.",
			effects: {
				push: "It pushes harder.",
				pierce: "It goes through foes.",
			},
		},
		whirlwind: {
			name: "Whirlwind",
			about: "A whirlwind that drags the foes around it to its center.",
			effects: {
				slow: "It slows.",
				reach: "It covers more ground.",
				chase: "It follows the nearest foe.",
			},
		},
		hurricane: {
			name: "Hurricane",
			about: "It turns around you and moves with you, and hits and pushes whoever comes close.",
			effects: {
				push: "It pushes harder.",
				stun: "It stuns whoever it touches first.",
				mana: "Each hit gives you mana.",
				multiply: "Two smaller ones leave it to chase foes.",
			},
		},
		"air-elemental": {
			name: "Air Elemental",
			about: "Calls a being of air that gathers foes, pushes them away and turns arrows aside.",
			effects: {
				push: "It pushes harder.",
				reach: "It gathers foes from further away.",
				reflect: "It sends arrows back at the foes.",
				area: "Each blow hits everyone around it.",
			},
		},
	},
	send: {
		"air-elemental": "Send your being of air at a foe",
	},
};
