/**
 * The texts of nature in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Naturaleza",
	spells: {
		wolf: {
			name: "Lobo",
			about: "Llama a un lobo veloz que persigue a los enemigos que se quedan lejos de vos.",
			effects: {
				slow: "Sus mordidas hacen más lentos a los enemigos.",
				multiply: "Salta dos veces seguidas.",
			},
		},
	},
	send: {
		wolf: "Mandá a tu lobo contra un enemigo",
	},
};
