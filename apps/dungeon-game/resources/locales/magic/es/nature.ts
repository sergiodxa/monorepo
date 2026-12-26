/**
 * The texts of nature in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Naturaleza",
	spells: {
		wolf: {
			name: "Lobo",
			about: "Llama a un lobo veloz que persigue a los enemigos que se quedan lejos de vos.",
			effects: {
				slow: "Sus mordidas hacen más lentos a los enemigos.",
				multiply: "Salta dos veces seguidas.",
			},
		},
		hawk: {
			name: "Halcón",
			about: "Llama a un halcón que se lanza desde el aire y descubre a los enemigos escondidos.",
			effects: {
				pierce: "Atraviesa a todos los enemigos de su camino.",
				stun: "Aturde cada tanto.",
				multiply: "Se lanza dos veces seguidas.",
			},
		},
		bear: {
			name: "Oso",
			about: "Llama a un oso enorme que se pone adelante, atrae a los enemigos y pega fuerte.",
			effects: {
				endure: "Dura más.",
				push: "Sus golpes empujan.",
				stun: "Sus golpes aturden cada tanto.",
				area: "Golpea el suelo y les pega a todos los que tiene alrededor.",
			},
		},
		"white-stag": {
			name: "Ciervo blanco",
			about:
				"Llama a un ciervo blanco que casi no pelea: cerca de él tus otros animales pegan más fuerte y se curan de a poco, y te devuelve maná.",
			effects: {
				mana: "Te devuelve más maná.",
				stamina: "También te devuelve energía.",
				endure: "Los animales que tiene cerca reciben heridas más chicas.",
				slow: "Hace más lentos a los enemigos que se le acercan.",
			},
		},
	},
	send: {
		wolf: "Mandá a tu lobo contra un enemigo",
		hawk: "Mandá a tu halcón contra un enemigo",
		bear: "Mandá a tu oso contra un enemigo",
		stag: "Mandá a tu ciervo contra un enemigo",
	},
};
