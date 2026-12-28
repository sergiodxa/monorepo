/**
 * The texts of water in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Agua",
	spells: {
		"water-jet": {
			name: "Chorro de agua",
			about: "Un chorro que empuja a un enemigo y lo moja: los rayos y el hielo le hacen más daño.",
			effects: { soak: "Moja por más tiempo.", pierce: "Atraviesa a los enemigos." },
		},
		geyser: {
			name: "Géiser",
			about:
				"El piso burbujea bajo un enemigo y estalla una columna de agua que lo aturde y lo moja.",
			effects: {
				soak: "Moja por más tiempo.",
				reach: "Su agua llega más lejos.",
				multiply: "Estalla bajo hasta tres enemigos.",
			},
		},
		"tidal-wave": {
			name: "Maremoto",
			about:
				"Una ola que cruza la sala y arrastra a los enemigos hasta que chocan contra una pared.",
			effects: {
				soak: "Moja por más tiempo.",
				stun: "Aturde al que choca contra una pared.",
				reach: "La ola es más ancha.",
				multiply: "Una segunda ola sigue a la primera.",
			},
		},
		cyclops: {
			name: "Cíclope",
			about:
				"Llama a un hijo de Poseidón, enorme y lento. Tira rocas de lejos y pisotea de cerca, lo que moja.",
			effects: {
				soak: "Sus rocas también mojan, y los enemigos quedan mojados por más tiempo.",
				stun: "Sus golpes aturden cada tanto.",
				reach: "Su pisotón llega más lejos.",
				multiply: "Tira dos rocas a la vez.",
			},
		},
	},
	send: {
		cyclops: "Mandá a tu cíclope contra un enemigo",
	},
};
