/**
 * The texts of the body in Spanish: its name, its spells with the effect each one gains, and how to send whoever it
 * calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Cuerpo",
	spells: {
		"far-fist": {
			name: "Puño lejano",
			about:
				"Lanza un puñetazo que cruza la sala. Es tan fuerte como el arma que llevás, y más fuerte con los puños. Suma a tu combo.",
			effects: {
				push: "Empuja más lejos.",
				multiply: "Un segundo puñetazo sigue al primero.",
			},
		},
		"hard-skin": {
			name: "Piel dura",
			about: "Por un rato los golpes te lastiman menos y no te interrumpen.",
			effects: {
				endure: "Dura más.",
				stamina: "Cada golpe que recibís te da aguante.",
				stun: "Quien te pega de cerca queda aturdido cada tanto.",
			},
		},
		frenzy: {
			name: "Frenesí",
			about: "Por un rato pegás más rápido y gastás menos aguante. Rinde más con los puños.",
			effects: {
				endure: "Dura más.",
				stun: "El último golpe de cada combo aturde.",
				reach: "Tus golpes llegan más lejos.",
				area: "El último golpe de cada combo sacude todo alrededor.",
			},
		},
		castor: {
			name: "Cástor",
			about: "Llama a Cástor, que boxea a tu lado. Pega más fuerte al enemigo que vos golpeás.",
			effects: {
				stun: "Sus golpes aturden cada tanto.",
				chase: "Corre hacia el enemigo que golpeás.",
				endure: "Aguanta más golpes.",
				multiply: "Pega dos veces seguidas.",
			},
		},
	},
	send: {
		castor: "Mandá a Cástor contra un enemigo",
	},
};
