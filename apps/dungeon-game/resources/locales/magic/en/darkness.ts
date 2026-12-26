/**
 * The texts of darkness in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Darkness",
	spells: {
		"venom-dart": {
			name: "Venom Dart",
			about: "A dart that poisons whoever it hits.",
			effects: {
				slow: "It slows.",
				multiply: "Three darts leave at once.",
			},
		},
		mist: {
			name: "Mist",
			about: "A cloud that poisons, where foes lose sight of you.",
			effects: {
				slow: "It slows.",
				reach: "It covers more ground.",
				chase: "It follows the nearest foe.",
			},
		},
		eclipse: {
			name: "Eclipse",
			about: "The room goes dark for a while: foes take damage and hit less hard.",
			effects: {
				slow: "It slows.",
				poison: "It poisons.",
				stamina: "Each hit gives you stamina.",
				explode: "The dark bursts when it ends.",
			},
		},
		shadow: {
			name: "Shadow",
			about: "Calls a shadow no foe notices. It comes out behind one, strikes it and hides again.",
			effects: {
				poison: "Its claws poison.",
				slow: "Its claws slow.",
				multiply: "It strikes a second foe before it hides.",
				stun: "Its claws stun now and then.",
			},
		},
	},
	send: {
		shadow: "Send your shadow at a foe",
	},
};
