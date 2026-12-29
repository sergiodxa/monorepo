/**
 * The words about rivals in English: who has what after a fall, the moment of meeting one again and of
 * beating it, what the town says of them, and their pages in the journal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import titles from "./titles/en";

export default {
	titles,
	/** A foe with its title, before more words and at the end of what is said. */
	titled: "{$name}, {$title},",
	called: "{$name}, {$title}",
	/** What a rival holds, as the end of a sentence. */
	piece: "your {$item}",
	crystals: "part of your crystals",
	and: "{$first} and {$last}",
	/** After a rescue: a new rival, one that won again and grew, what it took then, one that could not grow, and one that went away. */
	stays: "{$name}, the {$one} that beat you, has {$goods}. It waits on floor {$floor}.",
	again: "{$name} beat you again, and is stronger now. It goes by {$title}.",
	took: "It also took {$goods}.",
	still: "{$who} beat you again. It still waits on floor {$floor}.",
	gone: "{$name} went away, and what it had was left on floor {$floor}.",
	met: "{$who} remembers you. It has {$goods}.",
	/** The same for a slime, which comes back as a king: the first time, and each time it grows. */
	crowned:
		"{$name}, the {$one} that beat you, grew into a slime king with {$goods} inside. It waits on floor {$floor}.",
	larger: "{$name} beat you again, and is larger than before. It goes by {$title}.",
	/** The message as one falls, and under it, small, what came back or who has to be told. */
	banner: {
		fell: "You defeated {$name}",
		goods: "You got back {$goods}",
		many: "You got back {$count} things",
		tell: "Tell {$from}",
	},
	/** What the people of the town say of one. */
	town: {
		neighbor:
			"They say there's a {$one} called {$who} on floor {$floor}. And that it has {$goods}.",
		adventurer:
			"I saw {$who} on floor {$floor}, with {$goods}. Beat it and it's all yours again. Rest first.",
		feared:
			"{$who} on floor {$floor}? I go the other way. It beat you three times, and it still has {$goods}.",
	},
	journal: {
		title: "Rivals",
		about:
			".input {$rank :number}\n.match $rank\n1 {{A {$one}. It beat you once, and it has {$goods}. Beat it to get it back.}}\n2 {{A {$one}. It beat you twice, and it has {$goods}. Beat it to get it back.}}\n* {{A {$one}. It beat you three times, and it has {$goods}. It takes nothing more now. Beat it to get it back.}}",
	},
};
