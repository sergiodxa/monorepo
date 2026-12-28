/**
 * The texts of metal in Spanish: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Metal",
	spells: {
		nail: {
			name: "Clavo",
			about: "Un tiro rápido que ignora la mitad de la armadura.",
			effects: {
				pierce: "Atraviesa a los enemigos.",
				multiply: "Salen tres clavos a la vez.",
			},
		},
		chains: {
			name: "Cadenas",
			about:
				"Un gancho que atrapa a un enemigo y lo arrastra hasta vos. A los jefes los lastima, pero no los mueve.",
			effects: {
				reach: "Llega más lejos.",
				stun: "Aturde a quien atrapa.",
				multiply: "Salen tres cadenas, y cada una atrapa a un enemigo.",
			},
		},
		magnet: {
			name: "Imán",
			about:
				"Atrae a los enemigos y sus tiros a un punto, y después se cierra sobre ellos. Los jefes no se mueven.",
			effects: {
				reach: "Llega más lejos.",
				slow: "Ralentiza.",
				stun: "Aturde al cerrarse.",
				multiply: "Se cierra dos veces.",
			},
		},
		"iron-beast": {
			name: "Bestia de hierro",
			about:
				"Llama a una bestia que embiste en línea recta y le pega a todo el que está en el camino.",
			effects: {
				push: "Empuja a los enemigos.",
				endure: "Tiene más vida.",
				stun: "Aturde.",
				multiply: "Embiste dos veces seguidas.",
			},
		},
	},
	send: {
		"iron-beast": "Mandá a tu bestia de hierro contra un enemigo",
	},
};
