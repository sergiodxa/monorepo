/**
 * The texts of war in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "War",
	spells: {
		"battle-cry": {
			name: "Battle Cry",
			about:
				"A shout that shoves whoever is close. Your next blows hit harder, and until then you take less.",
			effects: {
				push: "It shoves further.",
				endure: "It strengthens eight blows.",
			},
		},
		banner: {
			name: "Banner",
			about: "Drives a banner into the floor. You and everybody on your side hit harder near it.",
			effects: {
				reach: "It covers more ground.",
				endure: "It stays for longer.",
				stamina: "Your stamina comes back faster near it.",
			},
		},
		terror: {
			name: "Terror",
			about:
				"The foes in a place run away and do not attack for a while. A boss only stops for a moment.",
			effects: {
				endure: "They run for longer.",
				reach: "It covers more ground.",
				pierce: "They run with their guard down: your hits ignore part of their armor.",
				bounce: "They pass their fear on to those they run by.",
			},
		},
		"standard-bearer": {
			name: "Standard-bearer",
			about:
				"Calls somebody with a standard who hardly fights. Everybody near them hits harder and heals.",
			effects: {
				endure: "They take more hits.",
				reach: "Their standard reaches further.",
				stamina: "Your stamina comes back faster near them.",
				area: "If they fall, their standard stays in the floor for a while.",
			},
		},
	},
	send: {
		"standard-bearer": "Send your standard-bearer at a foe",
	},
};
