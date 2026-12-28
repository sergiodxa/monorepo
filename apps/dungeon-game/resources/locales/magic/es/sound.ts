/**
 * The texts of sound in Spanish: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Sonido",
	spells: {
		"echo-wave": {
			name: "Eco",
			about: "Lanza una onda que atraviesa enemigos, rebota en las paredes y les vuelve a pegar.",
			effects: {
				bounce: "Rebota una vez más.",
				stun: "Aturde por un momento.",
			},
		},
		boom: {
			name: "Estruendo",
			about: "Un estallido de sonido a tu alrededor que aturde a los enemigos cercanos.",
			effects: {
				reach: "Llega más lejos.",
				push: "Empuja lejos a los enemigos.",
				multiply: "Lo sigue un segundo estruendo, más débil.",
			},
		},
		resonance: {
			name: "Resonancia",
			about: "Abre un área donde cada golpe a un enemigo también lastima a los demás.",
			effects: {
				reach: "El área es más grande.",
				endure: "Dura más.",
				stun: "Lo que resuena en los demás los aturde cada tanto.",
				explode: "Al final estalla, más fuerte cuantos más golpes hayan sonado.",
			},
		},
		"celestial-llama": {
			name: "Llama celestial",
			about: "Trae a una llama del cielo nocturno. Escupe de lejos y sus pasos aturden.",
			effects: {
				reach: "Sus pasos llegan más lejos.",
				slow: "Lo que golpea queda más lento.",
				endure: "Aguanta más golpes.",
				multiply: "Escupe dos veces a la vez.",
			},
		},
	},
	send: {
		llama: "Mandá a la llama contra un enemigo",
	},
};
