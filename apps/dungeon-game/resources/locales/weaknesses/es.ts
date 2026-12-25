/**
 * The weaknesses of the foes in Spanish: the types of damage, the words over a foe that is hit with one
 * that does better or worse than usual, and what the journal keeps of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	types: {
		slash: "corte",
		pierce: "punción",
		blunt: "golpe",
		fire: "fuego",
		ice: "hielo",
		lightning: "rayo",
		wind: "viento",
		earth: "tierra",
		light: "luz",
		darkness: "oscuridad",
	},
	verdicts: { weak: "Débil", resists: "Resiste", immune: "Inmune" },
	journal: {
		title: "Qué les duele",
		about: {
			weak: "Débil al daño de {$types}.",
			resists: "Resiste el daño de {$types}.",
			immune: "Inmune al daño de {$types}.",
		},
		unknown: "Todavía no encontraste a qué es débil.",
		and: "{$first} y {$last}",
	},
};
