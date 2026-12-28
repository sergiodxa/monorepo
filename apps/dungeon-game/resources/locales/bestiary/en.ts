/**
 * The bestiary in English: what it tells of each kind of foe as more is known of it, and of the ones with a
 * name, waiting or beaten.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Bestiary",
	count: "{$count} of {$all}",
	parts: "Parts of the bestiary",
	kinds: "Creatures",
	named: "With a name",
	/** The heads of the list, besides the names of the places. */
	groups: { unknown: "???", alone: "They travel alone" },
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
	page: {
		met: "Seen on {$floors}.",
		metSome: "You have already seen it.",
		found: "Found on {$floors}.",
		roams: "It has no floor of its own.",
		lost: "Not on any floor you have reached.",
		told: "You were told about this creature, but you have not met it yet.",
		beaten: "Beaten: {$count}",
		weak: "Weak to {$type}",
		resists: "Resists {$type}",
		immune: "Immune to {$type}",
		champions: "only champions",
		from: "from floor {$floor}",
		next: ".input {$count :number}\n.match $count\none {{Beat {$count} more to learn something else.}}\n* {{Beat {$count} more to learn something else.}}",
		deeper: "Deeper down it may resist something else.",
		whole: "You know all there is to know.",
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
