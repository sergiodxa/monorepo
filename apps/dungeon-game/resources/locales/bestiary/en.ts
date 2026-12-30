/**
 * The bestiary in English: what it tells of each kind of foe as more is known of it, and of the ones with a
 * name, waiting or beaten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import talk from "./talk/en";

export default {
	talk,
	title: "Bestiary",
	count: "{$count} of {$all}",
	parts: "Parts of the bestiary",
	kinds: "Creatures",
	named: "With a name",
	/** The heads of the list, besides the names of the places. */
	groups: {
		unknown: "???",
		dragons: "Dragons",
		elementals: "Elementals",
		slimes: "Slimes",
		undead: "Undead",
		ghosts: "Ghosts",
		golems: "Golems",
		goblins: "Goblins",
		orcs: "Orcs",
		alone: "They travel alone",
	},
	unknown: "???",
	unknownNote: "You have not met this creature yet.",
	back: "Back",
	open: "See it in the bestiary",
	/** Floors one by one or in a row, inside a sentence. */
	floors: {
		one: "floor {$list}",
		many: "floors {$list}",
		span: "{$from} to {$to}",
		and: "{$first} and {$last}",
	},
	/** What a screen reader hears of the frame of a kind in the list. */
	spots: {
		all: "You know its weak points.",
		some: "You know its weak points on some floors.",
	},
	page: {
		met: "Seen on {$floors}.",
		metSome: "You have already seen it.",
		/** How it lives, once one has fallen. */
		eats: "Hunts {$food}.",
		sleeps: "Sometimes asleep.",
		idles: "Sometimes at rest, with its light off.",
		wakeful: "Never sleeps.",
		found: "Found on {$floors}.",
		roams: "It has no floor of its own.",
		lost: "Not on any floor you have reached.",
		told: "You were told about this creature, but you have not met it yet.",
		nothing: "Nothing else is known.",
		/** What an adventurer told and the character has not seen: a floor, and whose word it is. */
		saidFloor: "{$name} says it is on floor {$floor}.",
		said: "says {$name}",
		/** What a neighbor told, before and after a fight found it wrong, with what it says struck out. */
		rumor: "Rumor from {$name}: {$claim}",
		wrong: "{$name} was wrong:",
		claims: {
			floor: "is on floor {$floor}",
			weak: "can't stand {$type}",
			resists: "resists {$type}",
			immune: "doesn't even feel {$type}",
		},
		/** The types of damage inside a rumor. */
		types: {
			slash: "slashing",
			pierce: "piercing",
			blunt: "blunt hits",
			fire: "fire",
			ice: "ice",
			lightning: "lightning",
			wind: "wind",
			earth: "earth",
			light: "light",
			darkness: "darkness",
			water: "water",
			energy: "energy",
		},
		beaten: "Beaten: {$count}",
		/** Where everybody knows how to hit it harder, and how many fell on the way there. */
		spots: "You know its weak points between floors {$from} and {$to}.",
		spotsAll: "You know its weak points on every floor.",
		spotsSoon: "Weak points, floors {$from} to {$to}: {$count} of {$all}.",
		weak: "Weak to {$type}",
		resists: "Resists {$type}",
		immune: "Immune to {$type}",
		champions: "only champions",
		from: "from floor {$floor}",
		next: ".input {$count :number}\n.match $count\none {{Beat {$count} more to learn something else.}}\n* {{Beat {$count} more to learn something else.}}",
		deeper: "Deeper down it may resist something else.",
		whole: "You know all there is to know.",
	},
	notices: {
		told: "There is something new in the bestiary.",
		spots:
			"You know the weak points of the {$one} now: you hurt it more between floors {$from} and {$to}.",
		right: "{$name} was right: the {$one} {$claim}.",
		wrong: "{$name} was wrong: it is not true that the {$one} {$claim}.",
	},
	names: {
		waiting: "Waiting",
		fallen: "Beaten",
		noneWaiting: "Nobody with a name is waiting for you.",
		noneFallen: "You have not beaten anybody with a name yet.",
		about: "{$species}, floor {$floor}",
		wins: ".input {$count :number}\n.match $count\n0 {{Never beat you.}}\n1 {{Beat you once.}}\n* {{Beat you {$count} times.}}",
		day: "Fell on day {$day}.",
		asks: "{$from} asked you about it.",
		today: "Here only today.",
		tomorrow: "Comes on day {$day}, for one day.",
	},
};
