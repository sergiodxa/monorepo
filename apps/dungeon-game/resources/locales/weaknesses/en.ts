/**
 * The weaknesses of the foes in English: the types of damage, the words over a foe that is hit with one
 * that does better or worse than usual, and what the journal keeps of it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	types: {
		slash: "slash",
		pierce: "pierce",
		blunt: "blunt",
		fire: "fire",
		ice: "ice",
		lightning: "lightning",
		wind: "wind",
		earth: "earth",
		light: "light",
		darkness: "darkness",
	},
	verdicts: { weak: "Weak", resists: "Resists", immune: "Immune" },
	journal: {
		title: "What hurts them",
		about: {
			weak: "Weak to {$types} damage.",
			resists: "Resists {$types} damage.",
			immune: "Immune to {$types} damage.",
		},
		unknown: "You have not found what it is weak to yet.",
		and: "{$first} and {$last}",
	},
};
