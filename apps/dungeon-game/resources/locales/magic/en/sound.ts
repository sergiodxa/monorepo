/**
 * The texts of sound in English: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Sound",
	spells: {
		"echo-wave": {
			name: "Echo",
			about: "Throws a wave that goes through foes, bounces off walls and hits them again.",
			effects: {
				bounce: "It bounces once more.",
				stun: "It stuns for a moment.",
			},
		},
		boom: {
			name: "Boom",
			about: "A burst of sound around you that stuns every foe near.",
			effects: {
				reach: "It reaches further.",
				push: "It pushes foes far away.",
				multiply: "A second boom follows, weaker.",
			},
		},
		resonance: {
			name: "Resonance",
			about: "Opens an area where each blow on a foe also hurts the others.",
			effects: {
				reach: "The area is larger.",
				endure: "It lasts longer.",
				stun: "What rings on the others stuns them now and then.",
				explode: "At the end it bursts, harder the more blows it heard.",
			},
		},
		"celestial-llama": {
			name: "Celestial Llama",
			about: "Calls a llama from the night sky. It spits from afar, and its steps stun.",
			effects: {
				reach: "Its steps reach further.",
				slow: "What it hits gets slower.",
				endure: "It takes more hits.",
				multiply: "It spits twice at once.",
			},
		},
	},
	send: {
		llama: "Send the llama at a foe",
	},
};
