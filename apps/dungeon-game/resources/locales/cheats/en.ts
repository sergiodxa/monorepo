/**
 * The texts of the cheats in English, which only whoever found them reads.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Cheats",
	unlocked: "There are cheats in the pause menu!",
	mark: "Cheats used",
	back: "Back",
	on: "on",
	off: "off",
	/** The parts of the menu. */
	groups: {
		character: "Character",
		magic: "Magic",
		gear: "Equipment",
		dungeon: "Dungeon",
		looks: "Just for looks",
	},
	hardcore:
		"This character has only one life, and earns everything with it. Here you can only change how the game looks.",
	errand: "Going to a floor and changing god wait until you register at the Guild.",
	fallen: "Wait until your character is back on their feet.",
	ask: {
		title: "Use cheats?",
		note: "This playthrough will be marked for good as one with cheats, and its journal will say so.",
		cancel: "Go back",
		confirm: "Use them",
	},
	lasting: {
		life: "Endless life",
		stamina: "Endless stamina",
		mana: "Endless mana",
		rare: "Every foe is rare",
	},
	heads: "Giant heads",
	greens: "Game Boy colors",
	purse: {
		title: "Coins and crystals",
		coins: "Coins: {$count}",
		crystals: "Crystals: {$count}",
		more: { coins: "{$count} more coins", crystals: "{$count} more crystals" },
		thousands: "+{$count}k",
	},
	floor: {
		title: "Go to a floor",
		pick: "Floor {$floor}",
		go: "Go",
		less: "{$count} floors up",
		more: "{$count} floors down",
	},
	growth: {
		title: "Attributes and level",
		level: "Reach level {$level}",
		next: "All: one letter up",
		top: "All to S",
		raise: "{$attribute}: {$letter}",
	},
	god: { title: "Change god", now: "Now: {$god}" },
	spells: {
		title: "Learn a spell",
		count: "{$count} spells",
		says: "Every spell is here. Learn the one you want.",
		leave: "Back",
		branch: "{$branch}: {$count} spells",
		see: "See its books",
		take: "Learn it or change its level",
		known: "You know it, at level {$level}.",
		level: "Level {$level}",
		less: "{$count} levels less",
		more: "{$count} levels more",
		into: "Place {$slot}: {$spell}",
		empty: "empty",
		holds: "{$spell} {$level}",
		set: "Leave it at level {$level}",
		choose: "Learn it in",
	},
};
