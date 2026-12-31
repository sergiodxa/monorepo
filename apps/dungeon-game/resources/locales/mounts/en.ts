/**
 * The animals to ride in English: what they are called, what they say of themselves when they are calmed, and
 * what the ranch tells.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	capybara: {
		name: "the capybara",
		calm: "Calm it",
		found:
			"Siesta, the capybara, trusts you. Standing still with no enemy awake, the dodge button gets you on and off.",
	},
	hare: {
		name: "the hare",
		calm: "Calm it",
		found:
			"Pampa, the hare, trusts you. Nobody runs like it, but it tires soon and two hits scare it away.",
	},
	armadillo: {
		name: "the armadillo",
		calm: "Calm it",
		found:
			"Nuez, the armadillo, trusts you. It is slower than the others, but it lasts longer and takes one more hit.",
	},
	lizard: {
		name: "the lizard",
		calm: "Calm it",
		found:
			"Lima, the lizard, trusts you. It gets its breath back sooner than anybody, but its dodge is short.",
	},
	otter: {
		name: "the otter",
		calm: "Calm it",
		found:
			"Perla, the otter, trusts you. Its dodge goes further than any other, and each one tires it more.",
	},
	grazer: "Go with {$name}",
	notices: {
		"mount-fled": "Too many scares: {$name} ran off. It waits in the next place without fights.",
		"mount-back": "You have {$name} back.",
		"mount-chosen": "From now on you ride {$name}.",
		"mount-same": "You already ride {$name}.",
		"mount-away": "The hare got away. You may meet it again on another floor.",
		"ranch-opened":
			"The town has a ranch now, where the workshop was. The animals that trust you live there.",
	},
};
