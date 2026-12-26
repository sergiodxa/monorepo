/**
 * The texts of necromancy in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Nigromancia",
	spells: {
		"skeleton-warrior": {
			name: "Esqueleto guerrero",
			about:
				"Llama a un esqueleto con espada y escudo. Su escudo frena parte de lo que viene de frente.",
			effects: {
				endure: "Aguanta más golpes.",
				reflect: "Devuelve parte de lo que frena su escudo.",
			},
		},
		"skeleton-archer": {
			name: "Esqueleto arquero",
			about:
				"Llama a un esqueleto con arco que tira desde muy lejos y retrocede ante los enemigos.",
			effects: {
				pierce: "Sus flechas atraviesan a un enemigo y le pegan al de atrás.",
				multiply: "Tira dos flechas a la vez.",
				stun: "Sus flechas aturden cada tanto.",
			},
		},
		"skeleton-mage": {
			name: "Esqueleto mago",
			about: "Llama a un esqueleto que tira oscuridad desde lejos.",
			effects: {
				poison: "Sus dardos envenenan.",
				multiply: "Tira dos dardos a la vez.",
				explode: "Sus dardos explotan.",
				chase: "Sus dardos siguen a su blanco.",
			},
		},
		"raise-fallen": {
			name: "Alzar caído",
			about:
				"Alza al último enemigo que venciste para que pelee por vos con sus propios ataques. Los jefes nunca se levantan.",
			effects: {
				endure: "Aguanta más golpes.",
				poison: "Sus golpes envenenan.",
				explode: "Explota al caer.",
				stun: "Sus golpes aturden cada tanto.",
			},
		},
	},
	send: {
		warrior: "Mandá a tu guerrero contra un enemigo",
		archer: "Mandá a tu arquero contra un enemigo",
		mage: "Mandá a tu mago contra un enemigo",
		raised: "Mandá a quien alzaste contra un enemigo",
	},
};
