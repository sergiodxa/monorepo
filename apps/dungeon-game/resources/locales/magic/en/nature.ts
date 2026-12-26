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
	},
	send: {
		wolf: "Send your wolf at a foe",
	},
};
