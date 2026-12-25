/**
 * The words about rivals in English: who has what after a fall, the moment of meeting one again and of
 * beating it, what the town says of them, and their pages in the journal.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** What a rival holds, as the end of a sentence. */
	piece: "your {$item}",
	crystals: "part of your crystals",
	and: "{$first} and {$last}",
	/** After a rescue: a new rival, one that won again, and one that went away. */
	stays: "{$name}, the {$one} that beat you, has {$goods}. It waits on floor {$floor}.",
	again: "{$name} beat you again, and is stronger now. It also took {$goods}.",
	still: "{$name} beat you again. It still waits on floor {$floor}.",
	gone: "{$name} went away, and what it had was left on floor {$floor}.",
	met: "{$name} remembers you. It has {$goods}.",
	beaten: "You beat {$name}. You got back {$goods}.",
	/** What the people of the town say of one. */
	town: {
		neighbor:
			"They say there's a {$one} called {$name} on floor {$floor}. And that it has {$goods}.",
		adventurer:
			"I saw {$name} on floor {$floor}, with {$goods}. Beat it and it's all yours again. Rest first.",
		feared:
			"{$name}, on floor {$floor}? I go the other way. It beat you three times, and it still has {$goods}.",
	},
	journal: {
		title: "Rivals",
		about:
			".input {$rank :number}\n.match $rank\n1 {{A {$one}. It beat you once, and it has {$goods}. Beat it to get it back.}}\n2 {{A {$one}. It beat you twice, and it has {$goods}. Beat it to get it back.}}\n* {{A {$one}. It beat you three times, and it has {$goods}. It takes nothing more now. Beat it to get it back.}}",
	},
};
