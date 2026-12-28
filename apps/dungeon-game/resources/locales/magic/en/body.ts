/**
 * The texts of the body in English: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Body",
	spells: {
		"far-fist": {
			name: "Far Fist",
			about:
				"Throws a punch across the room. As strong as the weapon you hold, and stronger with your fists. It adds to your combo.",
			effects: {
				push: "It pushes foes further.",
				multiply: "A second punch follows the first.",
			},
		},
		"hard-skin": {
			name: "Hard Skin",
			about: "For a while hits hurt you less and never interrupt you.",
			effects: {
				endure: "It lasts longer.",
				stamina: "Each hit you take gives you stamina.",
				stun: "Whoever hits you from close is stunned now and then.",
			},
		},
		frenzy: {
			name: "Frenzy",
			about: "For a while you strike faster and with less stamina. Best with your fists.",
			effects: {
				endure: "It lasts longer.",
				stun: "The last blow of each combo stuns.",
				reach: "Your blows reach further.",
				area: "The last blow of each combo shakes everything around.",
			},
		},
		castor: {
			name: "Castor",
			about: "Calls Castor, who boxes beside you. He hits harder on the foe you are hitting.",
			effects: {
				stun: "His blows stun now and then.",
				chase: "He runs to the foe you are hitting.",
				endure: "He takes more hits.",
				multiply: "He strikes twice in a row.",
			},
		},
	},
	send: {
		castor: "Send Castor at a foe",
	},
};
