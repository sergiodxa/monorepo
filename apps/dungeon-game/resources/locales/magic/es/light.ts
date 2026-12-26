/**
 * The texts of light in Spanish: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Luz",
	spells: {
		"ray-of-light": {
			name: "Rayo de luz",
			about: "Un rayo rápido que llega muy lejos.",
			effects: {
				stun: "Encandila por un momento.",
				bounce: "Rebota hacia otro enemigo o contra una pared.",
			},
		},
		sanctuary: {
			name: "Santuario",
			about:
				"Un círculo de luz que lastima a los enemigos y te devuelve aguante mientras estás adentro.",
			effects: {
				stamina: "Te da más aguante.",
				reach: "Cubre más lugar.",
				mana: "También te da maná.",
			},
		},
		healing: {
			name: "Curación",
			about:
				"Un estallido de luz que lastima a los enemigos cercanos y te trata una herida, una vez en cada piso de un viaje.",
			effects: {
				stun: "Encandila.",
				reach: "Llega más lejos.",
				stamina: "Te devuelve aguante.",
				multiply: "Trata dos heridas.",
			},
		},
		"light-elemental": {
			name: "Elemental de luz",
			about:
				"Llama a un ser que ilumina la sala, encandila a los enemigos y devuelve aguante. Casi no ataca.",
			effects: {
				stamina: "Devuelve más aguante.",
				reach: "Su destello llega más lejos.",
				mana: "También devuelve maná.",
				stun: "Su destello aturde cada tanto.",
			},
		},
	},
	send: {
		"light-elemental": "Mandá a tu ser de luz contra un enemigo",
	},
};
