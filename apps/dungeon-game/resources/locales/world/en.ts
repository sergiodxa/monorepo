/**
 * The texts of the screens of the dungeon in English: how a playthrough starts and ends, talking,
 * reading, trips, offerings and the journal. What is told in them is in the story's bundle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	notices: {
		guarded: "It fills the way down. The stairs are behind it.",
		horde: "A horde is coming out of the ground.",
		hordeGone: "The horde is over.",
		answered: "Everything shakes. A powerful monster has appeared on this floor.",
		risen: "The body gets up, and it still has its hands on what it was carrying.",
	},
	/** What the character feels on coming to a floor with something nobody told them of: that it is there, never where. */
	forebodings: {
		king: "Nobody makes a sound down here, as if they were all waiting for an order.",
		wanderer: "The walls have fresh marks, from something far too big for these rooms.",
		outbreak: "The same smell comes from every side.",
		sanctuary: "The air trembles, and there is no wind.",
		animal: "A small animal is breathing fast somewhere, scared.",
		horde: "Something scratches under the floor. It sounds like a lot of hands.",
	},
	/** The name over the bar of what is left of a horde. */
	horde: "Horde",
	/** What a champion has on top of its species, over its head when it notices the character. */
	traits: {
		burst: "Burst",
		ward: "Ward",
		embers: "Embers",
		call: "Call",
		frenzy: "Frenzy",
		thirst: "Thirst",
		mirror: "Mirror",
		shadow: "Shadow",
	},
	run: {
		title: "How do you want to play?",
		life: "If you fall",
		dungeon: "Dungeon",
		any: "A new one",
		last: "The last one ({$number})",
		number: "By number",
		field: "Number",
		missing: "Write the number of the dungeon, or choose a new one.",
		begin: "Begin",
		confirm: "Only one life",
	},
	over: {
		title: "The end",
		dungeon: "Dungeon number {$number}",
		leave: "Back to the title",
	},
	talk: {
		you: "You",
		next: "Go on",
		done: "Go on your way",
		fight: "Raise your guard",
		walk: "Walk away for now",
	},
	reading: {
		grave: "A grave",
		door: "The door of the Abyss",
		close: "Go on",
	},
	trips: {
		title: "The way home, and further down",
		note: "I know the way to the cities you have been to. You pay before we leave.",
		home: "Home",
		city: "The city on floor {$floor}",
		none: "You have not been to any city further down yet.",
		refused: "Those coins do not get you there.",
		stay: "Stay here",
	},
	offering: {
		note: "An offering makes the blessing of {$god} stronger until you are home.",
		price: "Leave {$price} coins",
		refused: "You do not have {$price} coins.",
		pray: "Pray",
		leave: "Move on",
	},
	journal: {
		title: "Journal",
		open: "Journal",
		ahead: "The way down",
		floors: "Floors {$from} to {$to}",
		found: "The one who went before",
		told: "The secrets of Evaristo",
		count: "{$count} of {$all}",
		empty: "Nothing yet. People talk, and some walls have things written on them.",
		floor: "Floor {$floor}",
		town: "The city",
		truth: "Secret {$number}",
		dungeon: "Dungeon number {$number}",
		oneLife: "Only one life",
		back: "Back",
	},
};
