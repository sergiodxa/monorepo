/**
 * The texts of illusion in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Ilusión",
	spells: {
		decoy: {
			name: "Señuelo",
			about:
				"Deja una copia tuya que se queda quieta. Los enemigos van hacia ella, y los golpes que le tiran pueden pegarles a otros enemigos.",
			effects: {
				endure: "Dura más.",
				explode: "Estalla al desaparecer.",
			},
		},
		invisibility: {
			name: "Invisibilidad",
			about:
				"Los enemigos te pierden de vista por un rato, aunque todavía te oyen correr. Tu primer golpe es más fuerte y la termina.",
			effects: {
				endure: "Dura más.",
				stun: "El primer golpe aturde.",
				explode: "El primer golpe estalla sobre los enemigos cercanos.",
			},
		},
		confusion: {
			name: "Confusión",
			about: "Los enemigos de un lugar pelean entre ellos. Un jefe solo duda por un momento.",
			effects: {
				endure: "Dura más.",
				reach: "Cubre más lugar.",
				stun: "Al terminar, los deja aturdidos.",
				area: "El lugar queda, y confunde a quien entre.",
			},
		},
		double: {
			name: "Doble",
			about: "Llama a un doble igual a vos, que pelea con el arma que llevás.",
			effects: {
				endure: "Aguanta más golpes.",
				stun: "Sus golpes aturden cada tanto.",
				reflect: "Devuelve parte de lo que recibe de frente.",
				explode: "Estalla al caer.",
			},
		},
	},
	send: {
		decoy: "Tu señuelo se queda en su lugar",
		double: "Mandá a tu doble contra un enemigo",
	},
};
