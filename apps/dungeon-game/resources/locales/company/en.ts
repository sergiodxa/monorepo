/**
 * The texts of the companions in English: the notice board of the Guild where they are hired, how each one
 * fights and the news of them on a trip.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Company",
	/** What the board says as it opens, and what somebody hired costs besides the advance. */
	greeting: "Whoever signs here goes down with you on your next trip.",
	greetingBelow:
		"Whoever signs here goes with you right away. The further down, the more they ask for.",
	share: "and {$share}% of the crystals",
	places: "Hired: {$count} of {$most}",
	coins: "Coins: {$coins}",
	leave: "Leave",
	empty: {
		/** Before the first trip, when nobody would go with a stranger. */
		before: "Nothing is pinned up yet. Go down once and come back: nobody signs with a stranger.",
		/** On a day when everybody is busy. */
		today: "There are no papers today. The board changes every morning.",
	},
	price: "{$price} coins",
	hired: "Hired",
	/** Somebody who comes for their own request: on their paper, and in place of a price. */
	guest: "Their request",
	free: "Comes along for their own request, for free",
	strength: "Level {$level}, {$letter}",
	advance: "Advance",
	back: "Gives back",
	trust: {
		name: "Trust",
		"0": "You barely know each other",
		"1": "You have fought together",
		"2": "They watch your back",
		"3": "They would follow you anywhere",
	},
	/** Why somebody cannot be hired, beside their name and when the player tries. */
	refusals: {
		full: "You cannot take anybody else. A better name in town makes room for a second one.",
		both: "You cannot take more than two.",
		coins: "You are short of {$missing} coins for the advance.",
		away: "{$name} is not on the board anymore.",
	},
	/** The question before hiring somebody, and what the board says after it. */
	ask: {
		title: "Hire {$name}?",
		note: "{$price} coins now, and {$share}% of the crystals on the trip. It ends when you come back up.",
		cancel: "Not yet",
		confirm: "Hire",
		done: "{$name} is already on the way to the dungeon. They wait for you beside the entrance.",
		joined: "{$name} is with you now.",
	},
	/** The question before letting somebody go, and what the board says after it. */
	dismiss: {
		title: "Let {$name} go?",
		note: "They go back to the Guild and you get your {$price} coins back.",
		cancel: "Keep them",
		confirm: "Let them go",
		done: "{$name} gave you the advance back. No hard feelings.",
		guestNote: "Goes back to the Guild. What you promised still stands.",
		guestDone: "{$name} goes back to the Guild. The request is still yours.",
	},
	ways: {
		guard: { name: "Guard", about: "Goes first with the shield up and draws the monsters." },
		archer: { name: "Archer", about: "Keeps away and shoots whatever comes near you." },
		heavy: { name: "Heavy", about: "Slow, with great swings that knock down." },
		quick: { name: "Quick", about: "Runs around the monsters and strikes from the side." },
		mage: { name: "Mage", about: "Stays behind and casts a single element." },
		caller: { name: "Caller", about: "Fights beside a small animal of their own." },
		duel: {
			name: "Duel",
			about: "Three hits in a chain with the weapon of your god, and then a breath.",
		},
	},
	/** What every signature move is good for. */
	opening: "Your next hit on it does much more.",
	signatures: {
		"adventurer-1": {
			name: "Door in the Face",
			about: "Slams the whole shield into a monster and leaves it stunned.",
		},
		"adventurer-2": {
			name: "Marked Spot",
			about: "Marks a spot, as on a map, and the arrow goes through the armor right there.",
		},
		"adventurer-3": {
			name: "Banked Embers",
			about: "Stops the monster with the shield and drives in a red-hot spear that keeps burning.",
		},
		"adventurer-4": {
			name: "First Lesson",
			about: "Shoves the monster back with the shield. The lesson is not to come closer.",
		},
		"adventurer-5": {
			name: "Thunder Soup",
			about: "Brings the hammer down with lightning inside and stuns whoever is under it.",
		},
		"adventurer-6": {
			name: "Express Delivery",
			about: "Runs past, cuts twice at the legs, and the monster slows down.",
		},
		"adventurer-7": {
			name: "Pardon Me",
			about: "Apologizes, steps in and lands an uppercut that stuns.",
		},
		"adventurer-8": {
			name: "First Snow",
			about: "Two frozen axes from the side, and the monster moves as if knee-deep in snow.",
		},
		"adventurer-9": {
			name: "Fifth Bolt",
			about: "Counts to five out loud and lets go an arrow of lightning that stuns.",
		},
		"adventurer-10": {
			name: "Footnote",
			about: "Writes something on the floor, and the dark there holds the monster by the feet.",
		},
		"adventurer-11": {
			name: "Let Out the String",
			about: "Lets go a gust that throws the monster far away.",
		},
		"adventurer-12": {
			name: "Asking the Earth",
			about: "Taps the floor with the scepter, and the earth takes the monster by the ankles.",
		},
		"adventurer-13": {
			name: "Two Mirrors",
			about: "Light goes from one mirror to the other and stuns the monster when it comes out.",
		},
		"adventurer-14": {
			name: "Loose Button",
			about: "The raven dives for something shiny, and its beak leaves poison behind.",
		},
		"adventurer-15": {
			name: "Good Dog",
			about: "The dog of bones bites a leg and does not let go, so the monster drags it along.",
		},
		"adventurer-16": {
			name: "Clear the Way",
			about: "One swing from side to side that sweeps the monster out of the way.",
		},
		"adventurer-17": {
			name: "Round Them Up",
			about: "The hound circles the monster as if it were a sheep, and it can hardly take a step.",
		},
		"adventurer-18": {
			name: "Carved in Stone",
			about: "Carves a rune with one blow of the hammer, spelled wrong, and it burns all the same.",
		},
		"adventurer-19": {
			name: "Final Bow",
			about: "Takes a bow in front, turns up behind, and leaves two daggers of poison.",
		},
		"adventurer-20": {
			name: "Red-Hot",
			about: "A blow straight from the forge that sets the monster on fire.",
		},
		"adventurer-21": {
			name: "High Tide",
			about: "Thrusts the trident with a whole wave behind it.",
		},
		noa: {
			name: "Enough",
			about:
				"A whole turn with the weapon that hits everything close by. You already know how it feels.",
		},
	},
	/** What is told of the one who went before, whose place is in the square. */
	forerunner: {
		done: "Noa goes back to the square.",
		hurt: "The Guild took Noa home to rest. In a few days their paper will be on the board again.",
		dismiss: "They go back to the square and give you your {$price} coins back.",
	},
	/** The news of them on a trip. */
	notices: {
		guest: "{$name} waits for you beside the entrance.",
		knelt: "{$name} is on one knee. Get close and hold the button to help.",
		"helped-up": "{$name} is back up.",
		done: "{$name} goes back to the Guild.",
		hurt: "The Guild took {$name} home, to rest for a few days.",
		trust: "{$name} trusts you more, and asks for less to go with you.",
	},
	/** The prompt beside somebody on one knee. */
	help: "Hold to help {$name}",
};
