/**
 * The texts of fire in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Fuego",
	spells: {
		fireball: {
			name: "Bola de fuego",
			about: "Una bola de fuego que le pega al primer enemigo que encuentra.",
			effects: { burn: "Quema.", explode: "Explota al pegar." },
		},
		"wall-of-flames": {
			name: "Muro de llamas",
			about: "Un muro de fuego que lastima a quien lo cruza.",
			effects: { burn: "Quema.", reach: "El muro es más largo.", push: "Empuja a quien lo toca." },
		},
		meteor: {
			name: "Meteoro",
			about: "Una roca que cae del cielo, con una gran explosión.",
			effects: {
				burn: "Quema.",
				stun: "Aturde.",
				area: "Deja fuego en el piso.",
				multiply: "Caen tres meteoros.",
			},
		},
		"fire-elemental": {
			name: "Elemental de fuego",
			about: "Llama a un ser de fuego que entra primero y deja brasas a su paso.",
			effects: {
				burn: "Sus golpes queman.",
				endure: "Aguanta más golpes.",
				area: "Cada golpe enciende el piso a su alrededor.",
				explode: "Estalla al caer.",
			},
		},
	},
	send: {
		"fire-elemental": "Mandá a tu ser de fuego contra un enemigo",
	},
};
