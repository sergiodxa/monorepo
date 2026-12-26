/**
 * The texts of ice in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Ice",
	spells: {
		shard: {
			name: "Shard",
			about: "A fast splinter of ice that flies far.",
			effects: { slow: "It slows.", pierce: "It goes through foes." },
		},
		blizzard: {
			name: "Blizzard",
			about: "A storm of snow that hurts whoever stays inside.",
			effects: {
				slow: "It slows.",
				reach: "It covers more ground.",
				chase: "It follows the nearest foe.",
			},
		},
		"ice-prison": {
			name: "Ice Prison",
			about: "Ice that holds a foe still, and hurts it when it breaks.",
			effects: {
				slow: "It slows whoever gets out.",
				explode: "The ice explodes when it breaks.",
				area: "It leaves ice on the floor.",
				multiply: "It holds up to three groups of foes.",
			},
		},
		"ice-elemental": {
			name: "Ice Elemental",
			about: "Calls a slow being of ice that slows every foe near it.",
			effects: {
				endure: "It takes more hits.",
				reach: "Its cold reaches further.",
				stun: "Its blows freeze now and then.",
				explode: "It breaks into splinters when it falls.",
			},
		},
	},
	send: {
		"ice-elemental": "Send your being of ice at a foe",
	},
};
