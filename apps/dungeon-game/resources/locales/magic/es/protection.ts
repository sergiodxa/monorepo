/**
 * Los hechizos de protección, en español rioplatense.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Protección",
	spells: {
		barrier: {
			name: "Barrera",
			about: "Un escudo de luz frena lo que viene de frente y devuelve los disparos.",
			effects: {
				endure: "Dura más.",
				reflect: "Quien le pega de cerca sale lastimado.",
			},
		},
		"shield-wall": {
			name: "Muro de escudos",
			about: "Salen escudos del piso. Los enemigos y sus disparos no pasan, y vos sí.",
			effects: {
				reach: "El muro es más largo.",
				endure: "Se queda por más tiempo.",
				reflect: "Devuelve los disparos.",
			},
		},
		"medusa-gaze": {
			name: "Mirada de Medusa",
			about:
				"Vuelve de piedra a los enemigos de adelante. Los golpes pesados los lastiman más. Un jefe solo va más lento un momento.",
			effects: {
				endure: "Son de piedra por más tiempo.",
				reach: "Llega más lejos.",
				explode: "Un golpe pesado a la piedra hace saltar pedazos que lastiman a quien está cerca.",
				slow: "Después quedan lentos por un rato.",
			},
		},
		"marble-warrior": {
			name: "Guerrero de mármol",
			about: "Llama a una estatua con escudo que se queda entre los enemigos y vos.",
			effects: {
				cover: "Cada tanto recibe un golpe que era para vos.",
				endure: "Aguanta más golpes.",
				push: "Sus golpes alejan a los enemigos.",
				reflect: "Devuelve parte de los golpes que frena con su escudo.",
			},
		},
	},
	send: {
		"marble-warrior": "Mandá a tu guerrero de mármol contra un enemigo",
	},
};
