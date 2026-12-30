/**
 * The words of the requests of the town in English: what is asked, what is left to do, the notices, the
 * journal, and the things and people a request is about.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import escorts from "./escorts/en";
import people from "./people/en";

export default {
	escorts,
	people,
	strangers: { teo: "Teo", elvira: "Elvira", rufo: "Rufo" },
	things: {
		cane: "the cane",
		bread: "the bread",
		toy: "the wooden knight",
		lamp: "the lamp",
		boots: "the boots",
		flower: "the flower",
		map: "the map",
		book: "the notebook",
		pot: "the pot",
		letter: "the letter",
		parcel: "the parcel",
		gloves: "the gloves",
		kite: "the kite",
		button: "the button",
		shovel: "the shovel",
		hammer: "the hammer",
		lamb: "the lamb",
		stone: "the stone",
		mask: "the mask",
		bird: "the brass bird",
	},
	/** What there is to do, in one line. */
	goals: {
		foe: "Beat {$name} on floor {$floor}. Its kind: {$species}",
		bring:
			"Beat {$count} {$species} and keep what they leave: {$part}. They live on floor {$floor}",
		find: "Find {$thing} on floor {$floor}",
		meet: "Find {$who} on floor {$floor}",
		deliver: "Take {$thing} to {$who}, on floor {$floor}",
		escort: "Take {$who} to floor {$floor}",
	},
	/** What foes leave for somebody who asked for it. */
	gathers: { wing: "Wings", bone: "Bones", fang: "Fangs", hide: "Hides", ear: "Ears" },
	/** What is told about somebody being taken to a floor. */
	escort: {
		terms: "They don't fight. They pay when you get there, and nothing if you go back or fall.",
		waiting: "Waiting for you beside the entrance",
		below: "Coming along with you",
		hurt: "The Guild carries {$from} home. You get no pay, and the town hears about it.",
		returned: "{$from} goes home without seeing floor {$floor}. You get no pay.",
		fell: "The Guild took {$from} home too. You get no pay.",
	},
	/** What is told about somebody who wants to be there for their own request. */
	guest: {
		comes:
			"They want to come along. They charge nothing, take no part of the crystals and wait beside the entrance.",
		full: "They would come along, but you already go down with two. You can do it without them.",
	},
	/** What is left once it is done. */
	due: "Done: go and tell {$from}",
	parts: "You have {$have} of {$count}",
	pay: "Pay: {$pay} coins",
	menu: {
		accept: "Yes, I'll do it",
		decline: "Not now",
		full: "You already have {$count} requests to see to. Finish one, or give one up.",
		go: "It's under way",
		together: "Come with me",
		drop: "I won't be able to",
	},
	met: { close: "Close", note: "{$from} will want to know." },
	journal: {
		title: "Requests",
		none: "Nobody is waiting for you. A sign over their head shows who needs something.",
		from: "{$from} asked",
	},
	notices: {
		found: "You have {$thing}. {$from} will be glad.",
		met: "{$who} is all right. {$from} will want to know.",
		delivered: "{$who} has {$thing}. {$from} will want to know.",
		gathered: "{$part}: {$have} of {$count}",
		paid: "{$from} pays you {$pay} coins",
	},
};
