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
		hawk: {
			name: "Halcón",
			about: "Llama a un halcón que se lanza desde el aire y descubre a los enemigos escondidos.",
			effects: {
				pierce: "Atraviesa a todos los enemigos de su camino.",
				stun: "Aturde cada tanto.",
				multiply: "Se lanza dos veces seguidas.",
			},
		},
	},
	send: {
		wolf: "Mandá a tu lobo contra un enemigo",
		hawk: "Mandá a tu halcón contra un enemigo",
	},
};
