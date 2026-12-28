/**
 * The texts of runes in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Runas",
	spells: {
		"blast-rune": {
			name: "Runa explosiva",
			about:
				"Tira una runa al piso. Estalla en un momento bajo un enemigo, o espera a que alguno la pise.",
			effects: {
				push: "Su estallido empuja a los enemigos.",
				reach: "Su estallido llega más lejos, y rodar deja una runa chica.",
			},
		},
		"binding-rune": {
			name: "Runa de atadura",
			about: "Tira una runa que daña y encadena a quien tenga encima, o a quien la pise después.",
			effects: {
				slow: "Los enemigos salen de sus cadenas más lentos.",
				reach: "Encadena desde más lejos, y rodar deja una runa chica.",
				explode: "Sus cadenas estallan al romperse.",
			},
		},
		"runic-circle": {
			name: "Círculo rúnico",
			about: "Traza un anillo de runas a tu alrededor que daña y echa a quien esté adentro.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "El anillo es más grande, y rodar deja una runa chica.",
				stun: "Aturde al primer contacto.",
				explode: "El anillo estalla al terminar.",
			},
		},
		valkyrie: {
			name: "Valquiria",
			about:
				"Llama a una guerrera de Odín que salta sobre los enemigos con su lanza, traza runas que frenan y te cura una vez cuando estás por caer.",
			effects: {
				pierce: "Su salto atraviesa a todos los enemigos del camino.",
				endure: "Aguanta más golpes, y rodar deja una runa chica.",
				multiply: "Salta dos veces seguidas.",
				explode: "Sus runas estallan al apagarse.",
			},
		},
	},
	send: {
		valkyrie: "Mandá a tu valquiria contra un enemigo",
	},
};
