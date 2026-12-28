/**
 * Every word of the game in English, the shape the other languages follow. A sentence that carries facts is
 * a function, so each language orders them as it speaks.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { ClassId } from "~/app/services/game/types";

const COUNTS = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight"];

const CLASSES: Record<ClassId, { one: string; many: string }> = {
	warrior: { one: "warrior", many: "warriors" },
	mage: { one: "mage", many: "mages" },
	thief: { one: "thief", many: "thieves" },
	cleric: { one: "cleric", many: "clerics" },
};

/** A small number in letters. */
function count(number: number): string {
	return COUNTS[number] ?? String(number);
}

function capitalize(text: string): string {
	return text.charAt(0).toUpperCase() + text.slice(1);
}

function list(parts: string[]): string {
	if (parts.length < 2) return parts.join("");
	return `${parts.slice(0, -1).join(", ")} and ${parts.at(-1)}`;
}

/** The words of the page. */
export const EN = {
	title: "Dungeon Builder",
	loading: "Lighting the torches…",
	failed: "The drawings could not be loaded. Reload the page to try again.",
	dungeon: "The dungeon, seen from above",
	tooSmall:
		"Dungeon Builder is made for a computer or an iPad. It needs a larger screen than this one.",

	ether: "Éter",
	arriving: (souls: number, ether: number) =>
		`${souls} ${souls === 1 ? "ánima" : "ánimas"} on the way (+${ether})`,
	tally: { groups: "Groups", killed: "Dead", escaped: "Escaped", lost: "Monsters lost" },

	pause: "Pause",
	resume: "Resume",
	paused: "Paused. You can still build.",
	pace: (pace: number) => `Speed ${pace}×`,
	follow: "Follow the group",
	unfollow: "Stop following",
	newGame: "New game",
	newGameAbout:
		"The same seed always brings the same adventurers. Leave it empty for one at random.",
	seed: "Seed",
	start: "Start",
	cancel: "Cancel",
	close: "Close",
	palette: "Build",
	rows: {
		traps: { name: "Traps", about: "Choose one, then a tile of the way." },
		rooms: { name: "Rooms", about: "Choose what gives a room its purpose, then its tile." },
		monsters: { name: "Monsters", about: "Choose one to summon, then its tile." },
	},
	favorites: {
		empty: { name: "Free place", about: "Pin a monster from the monsters row to keep it here." },
		pin: (name: string) => `Pin ${name} to the bar`,
		unpin: (name: string) => `Take ${name} off the bar`,
		replace: (name: string) => `The bar is full. Which one leaves its place to ${name}?`,
	},

	menu: {
		title: "Menu",
		name: "Name of this dungeon",
		continue: "Continue",
		save: "Save",
		load: "Load",
		open: "Play",
		delete: "Delete",
		back: "Back",
		none: "There is nothing saved in this browser yet.",
		nameless: "Dungeon without a name",
		kinds: { hand: "Saved by hand", auto: "Automatic save" },
		dungeonOf: (date: string) => `Dungeon of ${date}`,
		played: (milliseconds: number) => {
			let minutes = Math.floor(milliseconds / 60_000);
			if (minutes < 1) return "less than a minute";
			if (minutes < 60) return `${minutes} min`;
			return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
		},
		playedFor: (time: string) => `Played for ${time}`,
		saved: "Saved",
		savedAt: (date: string) => `Saved: ${date}.`,
		notSaved: "The game is not being saved.",
		deleted: "Deleted.",
		unreadable: "This save cannot be read. The others are not affected.",
		broken: "One of your saves cannot be read, so it was skipped. The others are not affected.",
		sure: "Are you sure?",
		askDelete: (name: string, kind: string) =>
			`${name} (${kind.toLowerCase()}) will be deleted for good.`,
		goesBack: (time: string) =>
			`This save was made after playing for ${time}, and you went further in this dungeon. If you go on from here, what came later will be replaced.`,
		goBack: "Go back to this save",
		leaveAnyway: "What you played since the last save will be lost if you leave.",
		leave: "Leave anyway",
		errors: {
			full: "There is no room left in the browser. Delete a save to make some.",
			blocked: "This browser does not let the page save anything.",
		},
	},

	floors: {
		name: "Floors",
		floor: (number: number) => `Floor ${number}`,
		visited: "adventurers inside",
		danger: "in danger",
		goTo: (number: number) => `Go to floor ${number}`,
		deepen: "Dig a new floor",
		deepenAbout: "It moves the core one floor down.",
		ask: (number: number) => `Dig floor ${number}?`,
		askAbout: (number: number, price: string) =>
			`The core moves down to floor ${number} for good, and stairs take its place. It costs ${price}. There you will have to dig from the stairs to the core: until then, ánimas wait at the stairs.`,
		yes: "Dig it",
	},
	stairs: {
		down: "Stairs down",
		up: "Stairs up",
		leads: (number: number) => `They lead to floor ${number}.`,
		closed: "Ánimas wait here until the way to the core is dug.",
	},

	tools: {
		dig: { name: "Dig", about: "Opens a tile of rock. Drag to dig a line." },
		fill: { name: "Fill", about: "Turns an empty tile back into rock." },
		spikes: { name: "Spikes", about: "Hurt whoever steps on them, then take a while to rearm." },
		sticky: { name: "Sticky floor", about: "Holds whoever steps on it, without hurting." },
		chest: {
			name: "Chest",
			about: "Its gold is the bait. A larger room draws people from farther.",
		},
		nest: {
			name: "Nest",
			about:
				"Raises goblins for free, one for each 4 tiles of its room. Monsters heal in it and defend it.",
		},
		goblin: { name: "Goblin", about: "Cheap and quick. Weak to steel." },
		skeleton: { name: "Skeleton", about: "Endures a long fight, but fears clerics." },
		troll: { name: "Troll", about: "Expensive and slow, and it hits very hard." },
		remove: { name: "Remove", about: "Takes a piece away and gives back part of its éter." },
	},

	refusals: {
		outside: "That is outside the floor.",
		"too-dear": "There is not enough éter.",
		"not-rock": "That is already dug.",
		"not-floor": "It needs a dug tile.",
		"not-joined": "Dig from a tile that is already open.",
		occupied: "Something is already there.",
		"blocks-the-way": "That would close the way to the core.",
		"nothing-there": "There is nothing to take away.",
		"no-chest": "There is no chest to keep it in.",
		"not-open": "First dig the way to the core of the last floor.",
		"core-in-danger": "There is somebody by the core. Wait until they are gone.",
	},

	classes: { warrior: "Warrior", mage: "Mage", thief: "Thief", cleric: "Cleric" },
	core: {
		name: "The core",
		about: "Turns ánimas into éter. Whoever reaches it drains it and leaves stronger.",
	},
	entrance: { name: "The entrance", about: "Adventurers come in and run away through here." },
	belongings: {
		gold: { name: "Dropped gold", about: "It draws others until you use it." },
		gear: { name: "Weapons and armor", about: "They draw others until you use them." },
	},
	facts: {
		level: "Level",
		health: "Health",
		gold: "Gold",
		worth: "Worth",
		kills: "Kills",
		drained: "Éter taken",
		escapes: "Times escaped",
		courage: "Group's courage",
		space: "Room size",
		tiles: (tiles: number) => `${tiles} ${tiles === 1 ? "tile" : "tiles"}`,
	},
	doing: {
		guard: "Keeping watch",
		fight: "Fighting",
		rest: "Healing at the nest",
		explore: "Looking around",
		steal: "Emptying a chest",
		disarm: "Disarming a trap",
		revive: "Reviving a companion",
		drain: "Draining the core",
		flee: "Running for the exit",
		held: "Stuck to the floor",
	},
	trap: {
		ready: "Ready",
		rearming: (seconds: number) => `Rearming, ${seconds} s left`,
		empty: "Empty",
	},
	nest: {
		lair: "Monsters summoned within about 10 tiles come here to heal, and defend it together. A larger room raises more goblins, heals faster and watches farther.",
		goblins: "Goblins",
		living: (living: number, most: number) => `${living} of ${most}`,
		next: (seconds: number) => `Next goblin: ${seconds}\u00a0s`,
		full: "Full. It raises another when one falls.",
		waiting: "Waiting: there are adventurers near.",
		crowded: "Waiting for a free tile beside it.",
		small: "This room is too small to raise goblins. It needs at least 4 tiles.",
		raised: "Raised in a nest. It cost nothing, and it gives no éter back when it falls.",
	},
	store: "Store in a chest",
	melt: "Melt into éter",

	hints: {
		way: "Drag from the entrance to the core.",
		join: "Dig from the stairs to the core. Until then, ánimas wait at the stairs.",
		bait: "Dig a side room for a chest.",
		defence: "Nothing defends that gold yet.",
		wait: "Someone will want that gold soon.",
		belongings: "Click what they left to use it.",
		full: "The core is full. Spend some éter.",
	},
	notices: {
		opened: "The way to the core is open.",
		entered: (classes: ClassId[]) => {
			let kinds = [...new Set(classes)].map((id) => {
				let many = classes.filter((one) => one === id).length;
				if (many > 1) return `${count(many)} ${CLASSES[id].many}`;
				return `a ${CLASSES[id].one}`;
			});
			if (classes.length === 1) return `Someone came in alone: ${list(kinds)}.`;
			return `${capitalize(count(classes.length))} came in: ${list(kinds)}.`;
		},
		rival: (name: string, id: ClassId | null, level: number | null) => {
			let known = id === null ? name : `${name}, the ${CLASSES[id].one},`;
			return `${known} is back${level === null ? "" : `, now level ${level}`}.`;
		},
		fleeing: (left: number, gold: number) => {
			let who = left === 1 ? "The last one is" : `The ${count(left)} left are`;
			return `${who} running for the exit${gold > 0 ? `, carrying ${gold} gold` : ""}.`;
		},
		stole: (name: string, gold: number) => `${name} took ${gold} gold from a chest.`,
		pickedUp: (name: string, gold: number) =>
			`${name} picked up ${gold} gold that was lying on the floor.`,
		draining: (name: string) => `${name} reached the core and is draining it.`,
		undefended: "Your last monster fell. Nothing walks the dungeon but them.",
		ended: (escaped: number, killed: number, gold: number, drained: number) => {
			let took = [
				...(gold > 0 ? [`${gold} gold`] : []),
				...(drained > 0 ? [`${drained} éter`] : []),
			];
			if (escaped === 0) return killed === 1 ? "They never got out." : "None of them got out.";
			let out = `${capitalize(count(escaped))} got out`;
			let end = killed === 0 ? `${out}, and nobody died.` : `${out} and ${count(killed)} died.`;
			return took.length === 0 ? `${end} They took nothing.` : `${end} They took ${list(took)}.`;
		},
		born: "Your nest raised its first goblin. It is free, and more will come while there is room.",
		deepened: "The core is here now.",
		joined: "The way to the core is open.",
		wentDown: "They came down the stairs.",
		emptied: "The core is empty. You cannot build until some éter comes back.",
	},
	look: "Look there",
};

/** The words every language has. */
export type Words = typeof EN;
