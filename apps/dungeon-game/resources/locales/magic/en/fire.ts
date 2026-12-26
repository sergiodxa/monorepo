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
	},
	send: {},
};
