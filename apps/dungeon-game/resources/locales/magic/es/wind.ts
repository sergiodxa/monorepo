/**
 * The texts of wind in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Viento",
	spells: {
		gust: {
			name: "Ráfaga",
			about: "Una hoja de viento que corta y empuja.",
			effects: {
				push: "Empuja más fuerte.",
				pierce: "Atraviesa a los enemigos.",
			},
		},
		whirlwind: {
			name: "Torbellino",
			about: "Un torbellino que arrastra a su centro a los enemigos que tiene cerca.",
			effects: {
				slow: "Hace más lentos a los enemigos.",
				reach: "Cubre más lugar.",
				chase: "Sigue al enemigo más cercano.",
			},
		},
		hurricane: {
			name: "Huracán",
			about: "Gira alrededor tuyo y se mueve con vos: le pega a quien se acerca y lo empuja.",
			effects: {
				push: "Empuja más fuerte.",
				stun: "Aturde la primera vez que toca a cada enemigo.",
				mana: "Cada golpe te da maná.",
				multiply: "Salen dos más chicos que persiguen enemigos.",
			},
		},
		"air-elemental": {
			name: "Elemental de aire",
			about: "Llama a un ser de aire que junta a los enemigos, los empuja y desvía las flechas.",
			effects: {
				push: "Empuja más fuerte.",
				reach: "Junta enemigos desde más lejos.",
				reflect: "Devuelve las flechas a los enemigos.",
				area: "Cada golpe alcanza a todos los que tiene alrededor.",
			},
		},
	},
	send: {
		"air-elemental": "Mandá a tu ser de aire contra un enemigo",
	},
};
