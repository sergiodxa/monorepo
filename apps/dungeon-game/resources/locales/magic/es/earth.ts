/**
 * The texts of earth in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Tierra",
	spells: {
		rock: {
			name: "Roca",
			about: "Una piedra pesada, lenta y fuerte.",
			effects: {
				stun: "Aturde por un momento.",
				explode: "Estalla en astillas al pegar.",
			},
		},
		spikes: {
			name: "Púas",
			about: "Una línea de piedra que sale del piso hacia adelante.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "La línea es más larga.",
				push: "Empuja a los enemigos.",
			},
		},
		earthquake: {
			name: "Terremoto",
			about:
				"El piso a tu alrededor tiembla por un rato: daña y frena a cada enemigo que esté encima.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "Cubre más terreno.",
				stun: "Aturde con el primer temblor.",
				area: "Deja grietas que lastiman.",
			},
		},
		golem: {
			name: "Gólem",
			about: "Llama a un gólem de piedra: lento y duro, y los enemigos van hacia él.",
			effects: {
				push: "Sus golpes empujan.",
				stun: "Sus golpes aturden cada tanto.",
				area: "Golpea el piso y alcanza a todos los que tiene alrededor.",
				explode: "Al caer, estalla en piedras.",
			},
		},
	},
	send: {
		golem: "Mandá a tu gólem contra un enemigo",
	},
};
