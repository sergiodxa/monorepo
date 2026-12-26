/**
 * The texts of ice in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Hielo",
	spells: {
		shard: {
			name: "Esquirla",
			about: "Una astilla de hielo, rápida y de largo alcance.",
			effects: { slow: "Hace más lentos a los enemigos.", pierce: "Atraviesa a los enemigos." },
		},
		blizzard: {
			name: "Ventisca",
			about: "Una tormenta de nieve que lastima a quien se queda adentro.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "Cubre más lugar.",
				chase: "Sigue al enemigo más cercano.",
			},
		},
		"ice-prison": {
			name: "Prisión de hielo",
			about: "Un hielo que deja quieto a un enemigo y lo lastima al romperse.",
			effects: {
				slow: "El que sale queda más lento.",
				explode: "El hielo explota al romperse.",
				area: "Deja hielo en el piso.",
				multiply: "Encierra hasta tres grupos de enemigos.",
			},
		},
		"ice-elemental": {
			name: "Elemental de hielo",
			about: "Llama a un ser de hielo, lento, que frena a todos los enemigos que tiene cerca.",
			effects: {
				endure: "Aguanta más golpes.",
				reach: "Su frío llega más lejos.",
				stun: "Sus golpes congelan cada tanto.",
				explode: "Al caer, estalla en esquirlas.",
			},
		},
	},
	send: {
		"ice-elemental": "Mandá a tu ser de hielo contra un enemigo",
	},
};
