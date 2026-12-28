/**
 * The texts of war in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Guerra",
	spells: {
		"battle-cry": {
			name: "Grito de guerra",
			about:
				"Un grito que empuja a quien está cerca. Tus próximos golpes pegan más fuerte, y mientras tanto recibís menos.",
			effects: {
				push: "Empuja más lejos.",
				endure: "Fortalece ocho golpes.",
			},
		},
		banner: {
			name: "Estandarte",
			about:
				"Clava un estandarte en el piso. Cerca de él, vos y quienes están de tu lado pegan más fuerte.",
			effects: {
				reach: "Cubre más terreno.",
				endure: "Se queda por más tiempo.",
				stamina: "Cerca de él, tu energía vuelve más rápido.",
			},
		},
		terror: {
			name: "Terror",
			about:
				"Los enemigos de un lugar huyen y no atacan por un rato. Un jefe solo se frena un momento.",
			effects: {
				endure: "Huyen por más tiempo.",
				reach: "Cubre más terreno.",
				pierce: "Huyen con la guardia baja: tus golpes ignoran parte de su armadura.",
				bounce: "Contagian su miedo a los enemigos que cruzan al huir.",
			},
		},
		"standard-bearer": {
			name: "Abanderado",
			about:
				"Llama a alguien con un estandarte que casi no pelea. Quienes están cerca pegan más fuerte y se curan.",
			effects: {
				endure: "Aguanta más golpes.",
				reach: "Su estandarte llega más lejos.",
				stamina: "Cerca suyo, tu energía vuelve más rápido.",
				area: "Si cae, su estandarte queda clavado por un rato.",
			},
		},
	},
	send: {
		"standard-bearer": "Mandá a tu abanderado contra un enemigo",
	},
};
