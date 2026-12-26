/**
 * The texts of the forge in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Forjado",
	spells: {
		"enchanted-edge": {
			name: "Filo encantado",
			about:
				"Tu arma brilla por un rato: pega más fuerte e ignora parte de la armadura. Es tan fuerte como el arma que llevás.",
			effects: {
				endure: "Dura más.",
				burn: "Tus golpes queman.",
			},
		},
		"floating-shield": {
			name: "Escudo flotante",
			about:
				"Un escudo gira a tu alrededor y frena el próximo golpe. Tus propios golpes lo mantienen girando por más tiempo.",
			effects: {
				push: "Empuja a quien le pega de cerca.",
				reflect: "Le devuelve el golpe a quien le pega de cerca.",
				multiply: "Giran dos escudos a tu alrededor.",
			},
		},
		"sword-rain": {
			name: "Lluvia de espadas",
			about: "Caen espadas sobre un lugar, con el tipo de daño y la fuerza del arma que llevás.",
			effects: {
				reach: "Cubre más terreno.",
				stun: "Aturde.",
				multiply: "Caen más espadas.",
				area: "Las espadas quedan clavadas y cortan a quien se acerca.",
			},
		},
		"living-armor": {
			name: "Armadura viviente",
			about:
				"Levanta una armadura vacía con un martillo, tan fuerte como el arma que llevás. Los enemigos van hacia ella.",
			effects: {
				endure: "Aguanta más golpes.",
				cover: "Cada tanto se pone delante de un golpe que iba hacia vos.",
				stun: "Sus golpes aturden cada tanto.",
				reflect: "Devuelve parte de lo que frena su blindaje.",
			},
		},
	},
	send: {
		"living-armor": "Mandá a tu armadura contra un enemigo",
	},
};
