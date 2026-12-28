/**
 * The texts of portals in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Portals",
	spells: {
		blink: {
			name: "Blink",
			about: "You vanish and appear further ahead, and wound whoever is on the way.",
			effects: {
				reach: "Takes you further.",
				explode: "Wounds whoever is near when you appear.",
			},
		},
		swap: {
			name: "Swap",
			about: "You change places with a foe, who is wounded and left dazed.",
			effects: {
				explode: "Wounds whoever is near the foe when it appears.",
				endure: "The foe is dazed for longer.",
				stun: "Whoever is near the foe is dazed too.",
			},
		},
		"two-doors": {
			name: "Two Doors",
			about:
				"Opens two doors that are one. You, your allies and shots go through. A foe comes out dazed.",
			effects: {
				slow: "Foes also come out slowed.",
				endure: "The doors stay open for longer.",
				explode: "Whoever comes out of a door wounds the foes around it.",
				reach: "The doors pull in the foes nearby.",
			},
		},
		"winged-messenger": {
			name: "Winged Messenger",
			about: "Calls a messenger who appears beside each foe, strikes and is gone.",
			effects: {
				push: "Its blows push harder.",
				endure: "Takes more hits.",
				multiply: "Visits more foes in a row.",
				stun: "Its blows stun now and then.",
			},
		},
	},
	send: {
		"winged-messenger": "Send your messenger at a foe",
	},
};
