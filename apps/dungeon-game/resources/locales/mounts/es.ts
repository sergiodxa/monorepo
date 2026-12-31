/**
 * The animals to ride in Rioplatense Spanish: what they are called, what they say of themselves when they are calmed, and
 * what the ranch tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	capybara: {
		name: "el carpincho",
		calm: "Calmarlo",
		found:
			"Siesta, el carpincho, confía en vos. Quieto y sin enemigos despiertos, el botón de esquivar te sube y te baja.",
	},
	hare: {
		name: "la liebre",
		calm: "Calmarla",
		found:
			"Pampa, la liebre, confía en vos. Nadie corre como ella, pero se cansa pronto y con dos golpes se asusta y se va.",
	},
	armadillo: {
		name: "el armadillo",
		calm: "Calmarlo",
		found:
			"Nuez, el armadillo, confía en vos. Es más lento que los demás, pero dura más y aguanta un golpe más.",
	},
	lizard: {
		name: "el lagarto",
		calm: "Calmarlo",
		found:
			"Lima, el lagarto, confía en vos. Recupera el aire antes que nadie, pero su esquive es corto.",
	},
	otter: {
		name: "la nutria",
		calm: "Calmarla",
		found:
			"Perla, la nutria, confía en vos. Su esquive llega más lejos que ninguno, y cada uno la cansa más.",
	},
	grazer: "Ir con {$name}",
	notices: {
		"mount-fled": "Demasiados sustos: {$name} se fue. Te espera en el próximo lugar sin peleas.",
		"mount-back": "Volvió {$name}.",
		"mount-chosen": "Desde ahora te lleva {$name}.",
		"mount-same": "Ya te lleva {$name}.",
		"mount-away": "La liebre se escapó. Capaz la encontrás en otro piso.",
		"ranch-opened":
			"El pueblo ahora tiene un rancho, donde estaba el taller. Ahí viven los animales que confían en vos.",
	},
};
