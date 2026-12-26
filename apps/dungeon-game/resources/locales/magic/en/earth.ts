/**
 * The texts of earth in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Earth",
	spells: {
		rock: {
			name: "Rock",
			about: "A heavy stone, slow and strong.",
			effects: {
				stun: "It stuns for a moment.",
				explode: "It bursts into splinters when it lands.",
			},
		},
		spikes: {
			name: "Spikes",
			about: "A line of stone that rises from the floor ahead.",
			effects: {
				slow: "It slows.",
				reach: "The line is longer.",
				push: "It pushes foes back.",
			},
		},
		earthquake: {
			name: "Earthquake",
			about: "The ground around you shakes for a while: it hurts every foe on it and stops them.",
			effects: {
				slow: "It slows.",
				reach: "It covers more ground.",
				stun: "It stuns whoever it shakes first.",
				area: "It leaves cracks that hurt.",
			},
		},
		golem: {
			name: "Golem",
			about: "Calls a golem of stone: slow and tough, and foes turn to it.",
			effects: {
				push: "Its blows push.",
				stun: "Its blows stun now and then.",
				area: "Strikes the ground and hits everyone around it.",
				explode: "Bursts into stones when it falls.",
			},
		},
	},
	send: {
		golem: "Send your golem at a foe",
	},
};
