/**
 * The spells of protection, in English.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Protection",
	spells: {
		barrier: {
			name: "Barrier",
			about: "A shield of light stops what comes from the front, and sends shots back.",
			effects: {
				endure: "It lasts longer.",
				reflect: "Whoever hits it from close gets hurt.",
			},
		},
		"shield-wall": {
			name: "Wall of Shields",
			about: "Shields rise from the floor. Foes and their shots do not get through, and you do.",
			effects: {
				reach: "The wall is longer.",
				endure: "It stays for longer.",
				reflect: "It sends shots back.",
			},
		},
		"medusa-gaze": {
			name: "Gaze of Medusa",
			about:
				"Turns the foes ahead to stone. Heavy blows hurt them more. A boss only slows down for a moment.",
			effects: {
				endure: "They are stone for longer.",
				reach: "It reaches further.",
				explode: "A heavy blow on stone throws pieces that hurt whoever is near.",
				slow: "They are slow for a while after it.",
			},
		},
		"marble-warrior": {
			name: "Marble Warrior",
			about: "Calls a statue with a shield that stays between the foes and you.",
			effects: {
				cover: "Now and then it takes a hit meant for you.",
				endure: "It takes more hits.",
				push: "Its blows push foes away.",
				reflect: "It gives back part of the hits its shield takes.",
			},
		},
	},
	send: {
		"marble-warrior": "Send your marble warrior at a foe",
	},
};
