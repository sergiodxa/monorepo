/**
 * The texts of darkness in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Oscuridad",
	spells: {
		"venom-dart": {
			name: "Dardo venenoso",
			about: "Un dardo que envenena a quien le pega.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				multiply: "Salen tres dardos a la vez.",
			},
		},
		mist: {
			name: "Niebla",
			about: "Una nube que envenena, donde los enemigos te pierden de vista.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "Cubre más lugar.",
				chase: "Sigue al enemigo más cercano.",
			},
		},
		eclipse: {
			name: "Eclipse",
			about: "La sala se oscurece por un rato: los enemigos reciben daño y pegan menos fuerte.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				poison: "Envenena.",
				stamina: "Cada golpe te devuelve aguante.",
				explode: "La oscuridad estalla al terminar.",
			},
		},
		shadow: {
			name: "Sombra",
			about:
				"Llama a una sombra que ningún enemigo nota. Aparece detrás de uno, le pega y se vuelve a esconder.",
			effects: {
				poison: "Sus garras envenenan.",
				slow: "Sus garras frenan.",
				multiply: "Le pega a un segundo enemigo antes de esconderse.",
				stun: "Sus garras aturden cada tanto.",
			},
		},
	},
	send: {
		shadow: "Mandá a tu sombra contra un enemigo",
	},
};
