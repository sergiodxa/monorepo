/**
 * The texts of lightning in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Rayo",
	spells: {
		spark: {
			name: "Chispa",
			about: "Barata y muy rápida, pero de corto alcance.",
			effects: { stun: "Aturde por un momento.", multiply: "Salen tres chispas a la vez." },
		},
		"chain-lightning": {
			name: "Cadena de rayos",
			about: "Un rayo que salta de un enemigo a otro.",
			effects: {
				stun: "Aturde.",
				reach: "Alcanza a más enemigos.",
				mana: "Cada enemigo que alcanza te da maná.",
			},
		},
		storm: {
			name: "Tormenta",
			about: "Por un rato caen rayos sobre los enemigos de la sala.",
			effects: {
				stun: "Aturde.",
				push: "Empuja.",
				area: "Deja el piso cargado.",
				multiply: "Caen el doble de rayos.",
			},
		},
		"thunder-elemental": {
			name: "Elemental de trueno",
			about: "Llama a un ser de trueno, muy rápido y frágil, que salta de un enemigo a otro.",
			effects: {
				stun: "Sus golpes aturden cada tanto.",
				bounce: "Salta a más enemigos.",
				endure: "Aguanta más golpes.",
				area: "Cada golpe alcanza a todos los que tiene alrededor.",
			},
		},
	},
	send: {
		"thunder-elemental": "Mandá a tu ser de trueno contra un enemigo",
	},
};
