/**
 * The texts of energy in Spanish: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Energía",
	spells: {
		"energy-orb": {
			name: "Orbe de energía",
			about:
				"Un orbe que persigue a su enemigo. Ningún enemigo es débil a la energía, y ninguno la resiste.",
			effects: {
				bounce: "Sigue hacia otro enemigo.",
				multiply: "Salen tres orbes a la vez.",
			},
		},
		"energy-beam": {
			name: "Rayo de energía",
			about:
				"Mantené el botón para lanzar un rayo que atraviesa a todos los enemigos en su camino. Gasta maná mientras dura.",
			effects: {
				reach: "El rayo es más ancho.",
				mana: "Cada golpe te devuelve un poco de maná.",
				bounce: "Rebota en una pared.",
			},
		},
		overflow: {
			name: "Desborde",
			about: "Un estallido a tu alrededor. Cuanto más maná te queda, más fuerte pega.",
			effects: {
				push: "Empuja a los enemigos.",
				reach: "Llega más lejos.",
				stun: "Aturde.",
				multiply: "Una segunda onda sigue a la primera.",
			},
		},
		"energy-spirit": {
			name: "Espíritu de energía",
			about: "Llama a un ser que tira sin parar. Sus golpes te dan un poco de maná.",
			effects: {
				chase: "Sus tiros persiguen a los enemigos.",
				mana: "Da más maná.",
				multiply: "Tira dos veces a la vez.",
				pierce: "Sus tiros atraviesan a un enemigo y le pegan al de atrás.",
			},
		},
	},
	send: {
		"energy-spirit": "Mandá a tu ser de energía contra un enemigo",
	},
};
