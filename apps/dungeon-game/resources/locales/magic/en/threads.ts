/**
 * The texts of threads in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Threads",
	spells: {
		needle: {
			name: "Needle",
			about: "Throws a needle with its thread, which wounds a foe and slows it.",
			effects: {
				bounce: "It goes on to another foe nearby.",
				multiply: "Throws three needles at once.",
			},
		},
		web: {
			name: "Web",
			about: "Spreads a net on the floor that holds whoever steps on it.",
			effects: {
				reach: "The net is wider.",
				endure: "It stays for longer.",
				multiply: "Spreads three nets.",
			},
		},
		"tied-fates": {
			name: "Tied Fates",
			about: "Ties three foes with one thread. Part of what wounds one wounds the rest.",
			effects: {
				slow: "Slows whoever is tied.",
				endure: "The thread lasts longer.",
				multiply: "Ties five foes.",
				explode: "When one falls, the thread pulls at the rest and wounds them.",
			},
		},
		"giant-spider": {
			name: "Giant Spider",
			about: "Calls a white and gold spider that wraps a foe and jumps to the next.",
			effects: {
				slow: "Whoever she wraps comes out slowed.",
				endure: "Takes more hits.",
				bounce: "Jumps to more foes.",
				area: "Leaves silk on the floor that slows foes.",
			},
		},
	},
	send: {
		"giant-spider": "Send your spider at a foe",
	},
};
