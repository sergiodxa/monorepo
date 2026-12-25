/**
 * The gems of the dungeon in English: what they are, what improving a piece with them asks, and how Bruno
 * explains them the first time.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: ".input {$count :number}\n.match $count\none {{Gem}}\n* {{{$count} gems}}",
	about:
		"A bit of the dungeon, still beating. To use it, choose a piece of gear here. Nobody buys them.",
	first: "Choose a piece in your inventory to use it. Bruno knows more about this.",
	improve:
		".input {$count :number}\n.match $count\none {{Improve with {$count} gem}}\n* {{Improve with {$count} gems}}",
	/** Why a piece in the inventory cannot be improved now, or not any more. */
	short:
		".input {$cost :number}\n.match $cost\none {{Improving it takes {$cost} gem. You have {$has}.}}\n* {{Improving it takes {$cost} gems. You have {$has}.}}",
	danger: "Gems take calm: not with a foe awake.",
	current: "Gems have nothing more to give it until you go deeper.",
	/** What a piece says right after it was improved. */
	improved: "Done: it is now {$rarity}, made for floor {$floor}.",
	updated: "Done: it is now as if made for floor {$floor}.",
	/** Why an improved piece sells for what it did. */
	price: "Whoever buys it pays for what it was before the gems.",
	title: "Improve: {$item}",
	rarity: "From {$from} to {$to}.",
	floor: "It was made for floor {$from}. It will be as if made for floor {$to}.",
	sure: "It also gains {$effect}: {$about}",
	pick: "Which property do you add?",
	back: "Back",
	ask: {
		title:
			".input {$count :number}\n.match $count\none {{Spend {$count} gem?}}\n* {{Spend {$count} gems?}}",
		has: "You have {$has}. This cannot be undone.",
		picked: "{$item}: {$from} to {$to}, with {$effects}.",
		floor: "{$item}: as if made for floor {$to}. Its rarity stays the same.",
		confirm: "Spend",
		cancel: "Not now",
	},
	/** What Bruno tells about the first one. */
	bruno: {
		opens:
			"Is that a gem? Let me see. It's a bit of the dungeon itself. Feel that? It still beats.",
		what: "For using, not for selling",
		whatNote: "The crystals foes leave are for selling. This, nobody buys. Not even me.",
		quality: "It improves what you wear",
		qualityNote:
			"{$uncommon} to make a piece Uncommon, {$rare} more for Rare, {$epic} more for Epic. No further. Each time you pick one of two properties.",
		floor: "And brings it up to date",
		floorNote:
			"It ends up as if made for the deepest floor you reached. If it is Epic or better, {$update} is enough for that.",
		how: "Choose the piece in your inventory, with no foe awake nearby. It never fails.",
		leave: "Thanks, Bruno",
	},
};
