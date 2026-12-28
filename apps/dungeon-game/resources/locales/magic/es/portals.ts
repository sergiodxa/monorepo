/**
 * The texts of portals in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Portales",
	spells: {
		blink: {
			name: "Parpadeo",
			about: "Desaparecés y aparecés más adelante, y lastimás a quien esté en el camino.",
			effects: {
				reach: "Te lleva más lejos.",
				explode: "Lastima a quien esté cerca cuando aparecés.",
			},
		},
		swap: {
			name: "Intercambio",
			about: "Cambiás de lugar con un enemigo, que sale con daño y queda sin poder actuar.",
			effects: {
				explode: "Lastima a quien esté cerca del enemigo cuando aparece.",
				endure: "El enemigo tarda más en recuperarse.",
				stun: "Quien esté cerca del enemigo tampoco puede actuar.",
			},
		},
		"two-doors": {
			name: "Dos puertas",
			about:
				"Abre dos puertas unidas. Pasan vos, tus aliados y los disparos. Un enemigo sale sin poder actuar.",
			effects: {
				slow: "Los enemigos además salen más lentos.",
				endure: "Las puertas quedan abiertas más tiempo.",
				explode: "Quien sale de una puerta lastima a los enemigos de alrededor.",
				reach: "Las puertas atraen a los enemigos cercanos.",
			},
		},
		"winged-messenger": {
			name: "Mensajero alado",
			about: "Llama a un mensajero que aparece junto a cada enemigo, pega y se va.",
			effects: {
				push: "Sus golpes empujan más.",
				endure: "Aguanta más golpes.",
				multiply: "Visita a más enemigos seguidos.",
				stun: "Cada tanto, su golpe aturde.",
			},
		},
	},
	send: {
		"winged-messenger": "Mandá a tu mensajero contra un enemigo",
	},
};
