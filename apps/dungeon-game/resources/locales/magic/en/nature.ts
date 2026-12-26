/**
 * The texts of nature in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Nature",
	spells: {
		wolf: {
			name: "Wolf",
			about: "Calls a fast wolf that chases foes who keep away from you.",
			effects: {
				slow: "Its bites slow.",
				multiply: "Leaps twice in a row.",
			},
		},
		hawk: {
			name: "Hawk",
			about: "Calls a hawk that dives from the air and finds the foes that hide.",
			effects: {
				pierce: "Its dive goes through every foe on its way.",
				stun: "Stuns now and then.",
				multiply: "Dives twice in a row.",
			},
		},
		bear: {
			name: "Bear",
			about: "Calls a big bear that stands in front, draws the foes to it and hits hard.",
			effects: {
				endure: "Lasts longer.",
				push: "Its blows push.",
				stun: "Its blows stun now and then.",
				area: "Strikes the ground and hits everyone around it.",
			},
		},
		"white-stag": {
			name: "White Stag",
			about:
				"Calls a white stag that seldom fights: near it your other animals hit harder and slowly heal, and it gives you mana back.",
			effects: {
				mana: "Gives you more mana back.",
				stamina: "Gives you stamina back too.",
				endure: "The animals near it take smaller wounds.",
				slow: "Slows the foes that come near it.",
			},
		},
	},
	send: {
		wolf: "Send your wolf at a foe",
		hawk: "Send your hawk at a foe",
		bear: "Send your bear at a foe",
		stag: "Send your stag at a foe",
	},
};
