/**
 * The texts of fire in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Fire",
	spells: {
		fireball: {
			name: "Fireball",
			about: "A ball of fire that hits the first foe it meets.",
			effects: { burn: "It burns.", explode: "It explodes when it lands." },
		},
		"wall-of-flames": {
			name: "Wall of Flames",
			about: "A wall of fire that hurts whoever crosses it.",
			effects: {
				burn: "It burns.",
				reach: "The wall is longer.",
				push: "It pushes back whoever touches it.",
			},
		},
		meteor: {
			name: "Meteor",
			about: "A rock from the sky, with a large explosion.",
			effects: {
				burn: "It burns.",
				stun: "It stuns.",
				area: "It leaves fire on the floor.",
				multiply: "Three meteors fall.",
			},
		},
		"fire-elemental": {
			name: "Fire Elemental",
			about: "Calls a being of fire that goes in first and leaves embers behind it.",
			effects: {
				burn: "Its blows burn.",
				endure: "It takes more hits.",
				area: "Each blow sets off the ground around it.",
				explode: "It bursts when it falls.",
			},
		},
	},
	send: {
		"fire-elemental": "Send your being of fire at a foe",
	},
};
