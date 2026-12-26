/**
 * The texts of the forge in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Forging",
	spells: {
		"enchanted-edge": {
			name: "Enchanted Edge",
			about:
				"Your weapon glows for a while: it hits harder and ignores part of the armor. As strong as the weapon you hold.",
			effects: {
				endure: "It lasts longer.",
				burn: "Your hits burn.",
			},
		},
		"floating-shield": {
			name: "Floating Shield",
			about:
				"A shield turns around you and stops the next hit. Your own hits keep it turning for longer.",
			effects: {
				push: "It pushes back whoever hits it from close.",
				reflect: "It strikes back whoever hits it from close.",
				multiply: "Two shields turn around you.",
			},
		},
		"sword-rain": {
			name: "Rain of Swords",
			about:
				"Swords fall on a place, with the type of damage and the strength of the weapon you hold.",
			effects: {
				reach: "It covers more ground.",
				stun: "It stuns.",
				multiply: "More swords fall.",
				area: "The swords stay in the floor and cut whoever steps close.",
			},
		},
		"living-armor": {
			name: "Living Armor",
			about:
				"Stands up an empty armor with a hammer, as strong as the weapon you hold. Foes turn to it.",
			effects: {
				endure: "It takes more hits.",
				cover: "Now and then it steps in front of a hit meant for you.",
				stun: "Its blows stun now and then.",
				reflect: "It gives back part of what its armor stops.",
			},
		},
	},
	send: {
		"living-armor": "Send your armor at a foe",
	},
};
