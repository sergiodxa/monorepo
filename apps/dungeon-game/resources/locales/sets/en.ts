/**
 * The sets of equipment: whose each one is, what its pieces are called, what it does once it is
 * complete, and what the inventory says of the ones the character has begun.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

/** The name of every piece, which the lists of items use too. */
export const SET_PIECE_NAMES = {
	"goblin-king-head": "Tin crown",
	"goblin-king-jewel": "Ring of the hoard",
	"lich-head": "Crown of bones",
	"lich-jewel": "Amulet of the lich",
	"rat-king-head": "Gnawed crown",
	"rat-king-jewel": "Cheese ring",
	"slime-king-head": "Jelly crown",
	"slime-king-jewel": "Sticky ring",
	"wasp-queen-head": "Honeycomb crown",
	"wasp-queen-jewel": "Honey amulet",
	"toad-king-head": "Crown of the pond",
	"toad-king-jewel": "Bubble ring",
	"triton-king-head": "Crown of pearls",
	"triton-king-jewel": "Seashell ring",
	"orc-king-head": "Iron crown",
	"orc-king-jewel": "Amulet of the tusk",
	"imp-king-head": "Crown of flames",
	"imp-king-jewel": "Ring of smoke",
	"wight-king-head": "Frozen crown",
	"wight-king-jewel": "Amulet of winter",
	"harpy-queen-head": "Crown of feathers",
	"harpy-queen-jewel": "Amulet of the screech",
	"lamia-queen-head": "Crown of the serpent",
	"lamia-queen-jewel": "Coiled ring",
	"lizardman-king-head": "Crown of the swamp",
	"lizardman-king-jewel": "Shell amulet",
	"oni-king-head": "Crown of horns",
	"oni-king-jewel": "Amulet of the club",
};

export default {
	title: "Sets",
	about: "A set gives its power only while you wear all of its pieces at once.",
	part: "Set: {$set}.",
	whole: "Complete: {$gives}",
	on: "The whole set is on you: {$gives}",
	count: "{$count} of {$all}",
	/** Where each piece is. */
	states: { worn: "On you", owned: "Yours", missing: "Still to be found" },
	lacks: "You still miss: {$pieces}.",
	ready: "You have it all: put it on to feel its power.",
	drops: "When it falls it leaves, one at a time: {$pieces}.",
	back: "Back",
	/** Whose each set is. */
	names: {
		"goblin-king": "The goblin king",
		lich: "The lich",
		"rat-king": "The rat king",
		"slime-king": "The slime king",
		"wasp-queen": "The wasp queen",
		"toad-king": "The toad king",
		"triton-king": "The triton king",
		"orc-king": "The orc king",
		"imp-king": "The imp king",
		"wight-king": "The wight king",
		"harpy-queen": "The harpy queen",
		"lamia-queen": "The lamia queen",
		"lizardman-king": "The lizardman king",
		"oni-king": "The oni king",
	},
	/** What each one does while it is worn whole. */
	gives: {
		"goblin-king": "One of every three foes you bring down leaves coins.",
		lich: "Each foe you bring down gives you back some mana.",
		"rat-king": "The more foes are near, the faster you move.",
		"slime-king": "A wound lets out a small slime that fights for you for a while.",
		"wasp-queen": "Every fifth hit in a row poisons.",
		"toad-king": "You roll further, and where you land you hurt whoever is near.",
		"triton-king": "Each charged attack throws a wave ahead.",
		"orc-king": "The more wounds you have, the harder you hit.",
		"imp-king": "After a wound you come out on the other side of the room.",
		"wight-king": "The cold around you slows whoever comes near.",
		"harpy-queen": "When you are wounded, a screech pushes everyone away.",
		"lamia-queen": "The last hit of each chain holds the foe in place.",
		"lizardman-king": "Your armor stops stronger blows.",
		"oni-king": "Each charged attack splits the ground ahead.",
	},
};
