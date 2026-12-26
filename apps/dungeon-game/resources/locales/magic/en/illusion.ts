/**
 * The texts of illusion in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Illusion",
	spells: {
		decoy: {
			name: "Decoy",
			about:
				"Leaves a copy of you that stands still. Foes go for it, and the blows meant for it can hit other foes.",
			effects: {
				endure: "It lasts longer.",
				explode: "It bursts when it is gone.",
			},
		},
		invisibility: {
			name: "Invisibility",
			about:
				"Foes lose sight of you for a while, though they still hear you run. Your first hit is stronger, and ends it.",
			effects: {
				endure: "It lasts longer.",
				stun: "The first hit stuns.",
				explode: "The first hit bursts over the foes around.",
			},
		},
		confusion: {
			name: "Confusion",
			about: "The foes in a place fight each other. A boss only hesitates.",
			effects: {
				endure: "It lasts longer.",
				reach: "It covers more ground.",
				stun: "Leaves them stunned as it ends.",
				area: "The place stays, and confuses whoever walks in.",
			},
		},
		double: {
			name: "Double",
			about: "Calls a double that looks like you and fights with the weapon you hold.",
			effects: {
				endure: "Takes more hits.",
				stun: "Its hits stun now and then.",
				reflect: "Gives back part of what it takes from the front.",
				explode: "Bursts when it falls.",
			},
		},
	},
	send: {
		decoy: "Your decoy stays where it is",
		double: "Send your double at a foe",
	},
};
