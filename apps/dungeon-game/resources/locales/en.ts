/**
 * The game's texts in English, the language the others are typed from. Keys inside a choice match the
 * ids the game saves, so a new dye or hairstyle fails to compile until it has a name.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import belongings from "./belongings/en";
import bestiary from "./bestiary/en";
import board from "./board/en";
import cheats from "./cheats/en";
import companions from "./companions/en";
import company from "./company/en";
import economy from "./economy/en";
import gems from "./gems/en";
import growth from "./growth/en";
import guildmates from "./guildmates/en";
import items from "./items/en";
import magic from "./magic/en";
import mounts from "./mounts/en";
import neighborhood from "./neighborhood/en";
import requests from "./requests/en";
import rivals from "./rivals/en";
import sets from "./sets/en";
import story from "./story/en";
import styles from "./styles/en";
import weaknesses from "./weaknesses/en";
import world from "./world/en";

export default {
	belongings,
	bestiary,
	board,
	cheats,
	company,
	companions,
	economy,
	items,
	magic,
	gems,
	mounts,
	neighborhood,
	requests,
	rivals,
	guildmates: {
		below: guildmates.below,
		lost: guildmates.lost,
		stories: guildmates.stories,
		without: guildmates.without,
	},
	growth: { ...growth, praying: { ...growth.praying, ...guildmates.praying } },
	sets,
	story,
	styles,
	world,
	weaknesses,
	loading: "Lighting the torches…",
	failed: "The game could not start in this browser.",
	/** How well the game runs, for whoever turned its panel on with a code on the title. */
	gauge: {
		shown: "Performance panel on.",
		hidden: "Performance panel off.",
		rate: "{$rate} FPS",
		work: "Frame {$average} ms, worst {$worst}",
		parts: "Engine {$engine}, drawing {$drawing}, rest {$rest}",
		late: "Late {$count}, longest wait {$longest} ms",
		place: "Floor {$floor}, foes {$foes}",
		outside: "Outside the dungeon",
		sheets: "Sheets to paint {$count}",
		canvas: "Canvas {$width}x{$height}, density {$density}",
		version: "Version {$name}",
		unnamed: "Development version",
	},
	title: {
		label: "Title screen",
		continue: "Continue",
		new: "New game",
		games: "Games",
		options: "Options",
		silent: "Press a key or click to turn the sound on",
		updated: "Game updated",
		behind: "There is a new version",
		update: "Update",
		version: "Version {$name}",
		silentTouch: "Tap the screen to turn the sound on",
		cancel: "Go back",
	},
	/** The list of the games, and what is asked before one is lost. */
	games: {
		title: "Games",
		full: "There is no room left in your browser for another game. Delete one you no longer play. You can save a copy of it first, in the options.",
		last: "Last played",
		number: "Game {$number}",
		godless: "No god yet",
		day: "Day {$day}",
		deepest: "Best floor {$floor}",
		newer: "From a newer version",
		newerNote: "Choose it while online to update.",
		broken: "Cannot be read",
		brokenNote: "It is damaged, or from another version of the game.",
		delete: "Delete game {$number}",
		replaceTitle: "Replace game {$number}?",
		deleteTitle: "Delete game {$number}?",
		deleteNote: "It is deleted for good, with its character.",
		deleteConfirm: "Delete",
		files: "Copies",
		copy: "Save a copy",
		copyNote: "Choose the game to copy.",
		bring: "Bring a copy",
		replaceNote:
			"It is the same game as the one in the file. What you have now is deleted for good, and the file takes its place.",
		placeConfirm: "Replace it",
		/** What the list tells about the files. */
		news: {
			copied: "The copy is ready.",
			placed: "Your game is in the list.",
			broken: "This file has no game in it. Nothing changed.",
			newer: "This file is from a newer version of the game. Update the game and try again.",
			ended: "This character had one life and already lost it here. The game stays over.",
			full: "Your browser has no room for this game. Nothing changed.",
			press: "Your browser asks for Enter, a click or a tap to open your files.",
		},
	},
	options: {
		title: "Options",
		volume: "Sounds",
		music: "Music",
		vibration: "Vibration",
		on: "On",
		off: "Off",
		language: "Language",
		muted: "Sound off",
		fullScreen: "Full screen",
		leaveFullScreen: "Leave full screen",
		fullScreenRefused: "Your browser asks for Enter or a click to do this.",
		back: "Back",
	},
	/** What makes the game easier for whoever turns it on. */
	aids: {
		title: "Assists",
		warnings: "Longer warnings",
		fires: "Healing fires",
		words: "Texts",
		colors: "Warnings",
		choices: { usual: "Normal", large: "Large", blue: "Blue", white: "White" },
		about: {
			words: "What you read while you play.",
			colors: "The color of what will hit.",
			warnings: "Half a second more to dodge.",
			fires: "Resting heals all your wounds.",
		},
	},
	/** How to add the game to the home screen of an iPhone. The names are the ones the phone shows. */
	install: {
		title: "Full screen",
		share: "Choose Share in Safari's menu.",
		add: "Under View More, choose Add to Home Screen.",
		open: "Open the game from its new icon.",
		note: "It opens without Safari's bars. The game you have here stays in Safari, and the app starts a new one.",
	},
	/** The names on the doors of the town. */
	places: {
		home: "Your home",
		guild: "Guild",
		church: "Church",
		smith: "Smithy",
		shop: "Shop",
		bank: "Bank",
		ranch: "Ranch",
		"house-1": "Kitchen",
		"house-5": "Barber",
		dungeon: "Dungeon",
	},
	prompts: {
		bed: "Sleep until tomorrow",
		statue: "Pray to {$god}",
		statueNone: "Pray",
		"high-altar": "Look at the altar",
		memorial: "Read the memorial",
		"notice-board": "Look for company",
		"street-board": "Read the notices",
		alms: "Take the potions",
		"stairs-down": "Go down to the dungeon",
		"stairs-up": "Leave the dungeon",
		lairDown: "Go down to the lair",
		lairUp: "Go back up to the door",
		deeper: "Go down to floor {$floor}",
		shallower: "Go up to floor {$floor}",
		bag: "Take back your bag",
		chest: "Open the chest",
		bookcase: "Look at your books",
		showcase: "Look at your Collection",
		loot: "Pick up: {$item}",
		wear: "Put it on now: {$item}",
		passage: "Take the passage to the other stairs",
		campfire: "Rest by the fire",
		embers: "The fire is out",
		enter: "Go in",
		knock: "Knock on the door",
		exit: "Go out",
		dungeon: "Enter the dungeon",
		talk: "Talk",
		counter: "Talk to {$name}",
		kitchen: "Ask what there is to eat",
		barber: "Sit down for a haircut",
	},
	notices: {
		unkept:
			"Your browser has no room to save. Until you delete a game you no longer play, what you do now is not kept.",
		update: "There is a new version of the game. You can update from the title screen.",
		slept: "You slept. Day {$day}.",
		unmoved: "{$god} has nothing new to write. Fight, then come back.",
		chosen: "You worship {$god} now. Pray at home, and what you learned will be written down.",
		jobReady: "You finished the Guild's job. Hand it in by day {$day}.",
		jobFailed: "The Guild's job ran out of days. They think less of you now.",
		rescued: "You lost what you had learned.",
		rescuedBag: "You lost what you had learned, and your bag is still down there.",
		bag: "You found your bag, with what others left in it.",
		floor: "Floor {$floor}",
		camp: "Floor {$floor}. Somebody left a fire burning here.",
		chest: "The chest had {$coins} coins.",
		opened: "The passage is open for good.",
		rested: "You treated a wound and some of your gear.",
		wornSword: "Your sword is about to break.",
		wornArmor: "Your armor is about to break.",
		wornShield: "Your shield is about to break.",
		lostSword: "Your sword broke. You still have your fists.",
		lostArmor: "Your armor broke. Every hit counts now.",
		lostShield: "Your shield broke. You'll have to dodge.",
		recalling: "The stone is taking you back. Don't move.",
		interrupted: "You were cut short. The stone is still on your belt.",
		recalled: "The stone brought you to the entrance, with everything you gathered.",
		town: "The town. The dungeon's entrance is in the main square.",
	},
	closed: "Nobody answers. This house is not open yet.",
	people: {
		"neighbor-1": {
			name: "Tomé",
			first: "In my day the dungeon had the same stairs. They were better, though.",
			second:
				"Forty years, and not one wall has moved. What changes every day is who's waiting inside.",
			third:
				"Running, down there? They'll hear you a long way off. Walk. Nobody's chasing you. Yet.",
		},
		"neighbor-2": {
			name: "Ramona",
			first:
				"Leather's like dough. It holds until it doesn't, and every hit it stops wears it down.",
			second: "Shields break too, you know. Dodge what you can dodge and yours will last longer.",
			third:
				"Is that cut on your sleeve new? Don't look at me. I knead bread, I don't patch armor.",
		},
		"neighbor-3": {
			name: "Pipa",
			first: "I've got a shield too! It's the lid of the big pot. Don't tell my mom.",
			second:
				"If you put your shield up right, right when they hit you, bam! They get it back. The lid won't do it.",
			third:
				"If you roll, nothing can hit you. I practice against that bench, and so far I'm winning.",
		},
		"neighbor-4": {
			name: "Ulises",
			first: "You go in there on purpose? I take two lamps just to go down to my cellar.",
			second:
				"They say everything down there is afraid of something. Wolves of fire, skeletons of a good hammer. Me, of the stairs.",
			third:
				"On every floor the worst one waits at the far end, by the stairs. I wait here, to be safe.",
		},
		"neighbor-5": {
			name: "Berta",
			first: "Look at the state of you! Sleep the whole night and you'll get up without a scratch.",
			second:
				"Sleep before you go down. Going in with yesterday's wound does half their work for them.",
			third:
				"Fell, and not a coin left for potions? They leave some on the altar of the church. Wipe your boots first.",
		},
		"neighbor-6": {
			name: "Flora",
			first:
				"What you learn down there isn't yours until your god writes it. Pray at home, before their statue.",
			second:
				"Fall before you pray and what you learned is lost. So is patience, but that one comes back.",
			third: "I leave flowers for Týr at home. He's made of stone, but I'd swear he smiled once.",
		},
		"neighbor-7": {
			name: "Celina",
			first: "Stand up straight. I'm measuring you, not greeting you.",
			second:
				"I made armor for thirty years. Yours is hanging from the wrong shoulder. No, the other one.",
			third: "Bruno mends it before it breaks, and after. Before costs less. I measured both.",
		},
		"neighbor-8": {
			name: "Anselmo",
			first: "Hold it up to the light. Now breathe. That's how you look at a ring.",
			second: "I closed the workshop. My hands still wake up early. I give them tea.",
			third: "Small things take long. That's why they're small.",
		},
		"adventurer-1": {
			name: "Ragnar",
			first: "I made it to floor nine. Well, three. But I've told it three times.",
			second:
				"Seen a skeleton in another color? It drops a bigger crystal. Some hit harder, too. They told me that part late.",
			third:
				"I didn't fall. I left my bag down there on purpose. Trouble is, every day somebody helps themselves to it.",
		},
		"adventurer-2": {
			name: "Ingrid",
			first:
				"At the end of each floor there's a passage to its entrance. Cross it once and it stays open for good.",
			second: "I draw maps. First I mark the stairs. Then I mark the way I'd run.",
			third:
				"If they haven't seen you, come up from behind, and don't run. No armor stops that first hit.",
		},
		"adventurer-3": {
			name: "Fermín",
			first:
				"There's a fire every three floors. It treats one wound and mends some of your gear, once a trip.",
			second:
				"A guard with a shield? Get around it, it's slow to turn. Or hit the shield until it breaks.",
			third: "Half a bag brought home beats a full one left below. Pride doesn't pick up crystals.",
		},
		noa: {
			name: "Noa",
			first: "You signed. Good. You and me, on the same side of the door this time.",
			second: "I already spent the advance. On soup. I owed a lot of it.",
			third:
				"You go ahead and I go beside you. I tried going down alone, and I do not recommend it.",
		},
		...guildmates.people,
	},
	gear: {
		condition: {
			whole: "No damage",
			worn: "Worn",
			failing: "About to break",
			broken: "Broken",
		},
	},
	/** An amount with the marks the language writes in it. */
	amounts: { whole: "{$count}" },
	trade: {
		coins: "Coins",
		crystals: "Crystals",
		leave: "Leave",
		free: "Free",
		sections: "What you want to do",
		keepers: {
			guild: {
				name: "Evaristo",
				greeting: "Crystals go on the scale. Muddy boots do not.",
				sold: "I counted twice and got the same both times. Here you are.",
				nothing: "The scale says zero. Bring me a crystal and we'll talk.",
				jobs: "One job at a time. And hand it in here, not through the window.",
				taken: "I've written your name down. In ink.",
				paid: "Job done and paid. I like it when the numbers match.",
				gaveUp: "I'll cross your name out. Ink, you know. It never quite goes away.",
				bag: "One bag. It holds more than it looks, and I have the numbers to prove it.",
			},
			smith: {
				name: "Bruno",
				greeting: "Let's see what you've brought me. No, don't tell me how it happened. I can see.",
				repaired: "Done. Try not to get hit right there.",
				bought: "It suits you. Let's see it come back in one piece this time.",
				painted: "That came out nice. The skeletons won't care, but I do.",
				reforged: "I've never had scales like these on the anvil.",
				used: "Take it. It's seen some years, but it still does the job.",
				refused: "The forge doesn't pay for itself, you know.",
				sold: "I can melt that down. Here you go.",
			},
			shop: {
				name: "Nina",
				greeting:
					"Come in, come in! If you break it, it's yours. If you don't, I'll sell it to you anyway.",
				potion: "Drink it in one go. Thinking about it only makes it worse.",
				mana: "It tastes like a storm. Your tongue will be blue until tomorrow. It suits you.",
				stamina: "I had half of one this morning. I've cleaned the shop twice. And the roof.",
				stone:
					"Once you use it, don't move until you're back. If something hits you, you start over.",
				refused: "I'll save you one. Well, no, but there's always tomorrow.",
				bought: "Lovely choice! That one had been staring at me all week.",
				sold: "Ooh, is that real? No, don't tell me. I'll take it.",
			},
		},
		/** What whoever trades below ground says first. */
		below: {
			shop: "Down here everything costs more. Carrying it down those stairs isn't free.",
			smith: "Down here everything costs more. The coal comes by the stairs, like you.",
			guild: "Sell your crystals right here. If you fall further down, they fall with you.",
			sale: "For what you sell I pay the same as in town. I have a heart. A small one.",
			sold: "Heavy ones. Good for you, bad for my back.",
			names: { guild: "The Guild", shop: "The stall", smith: "The forge" },
		},
		/** Several things sold at once. */
		together: {
			pick: "Mark what you want to sell",
			sell: ".input {$count :number}\n.match $count\none {{Sell {$count} thing for {$price}}}\n* {{Sell {$count} things for {$price}}}",
			ask: ".input {$count :number}\n.match $count\none {{Sell it?}}\n* {{Sell these {$count} things?}}",
			askNote: "{$list}. All for {$price} coins. What you sell doesn't come back.",
			more: "and {$count} more",
			kept: "Not for sale",
		},
		back: "Go back",
		sell: "Sell",
		askBuyNote: "{$name} for {$price} coins. It goes in your bag.",
		askSell: "Sell it?",
		askSellNote: "{$name} for {$price} coins.",
		bags: {
			basic: "Basic bag",
			good: "Good bag",
			fine: "Fine bag",
			master: "Master bag",
			note: "Holds {$slots} items and {$crystals} crystals. Yours holds {$now} items.",
			askNote: "{$name} for {$price} coins. Everything you carry moves to it.",
			largest: "There is no larger bag than yours.",
		},
		tabs: {
			sell: "Sell crystals",
			jobs: "Jobs",
			repair: "Repair",
			paint: "Paint",
			reforge: "Forge again",
			buy: "Buy",
			sale: "Sell",
			belt: "Belt",
			bag: "Bigger bag",
		},
		offers: {
			sell: "Sell all your crystals",
			sellNote: "The price is always the same.",
			pouchNote: "The Guild would pay {$coins} for them, and they would count for your job.",
			askPouch: "All of them for {$price} coins. The Guild would pay {$coins}.",
			all: "Repair everything",
			allNote: "Everything you wear is free of damage again.",
			repairNote: "Free of damage again.",
			usedSword: "A used sword",
			usedSwordIn: { left: "A used sword, left hand", right: "A used sword, right hand" },
			usedArmor: "Used armor",
			usedShield: "A used shield",
			usedShieldIn: { left: "A used shield, left hand", right: "A used shield, right hand" },
			usedNote: "Nobody goes down without gear. This one's on the house.",
			paint: "Paint your armor",
			paintNote: "Only the color changes.",
			reforgeNote: "It takes the shape of any other weapon, and keeps everything else.",
			askReforge: "Forge it again?",
			askReforgeNote:
				"It turns into: {$name}, for {$price} coins. You can change it again whenever you want.",
			reforge: "Forge it",
			potion: "Potion",
			potionNote: "Treats one wound.",
			mana: "Mana potion",
			manaNote: "Gives back half of your mana.",
			stamina: "Stamina potion",
			staminaNote: "Fills your stamina. For {$seconds} seconds, nothing you do spends it.",
			stone: "Return stone",
			stoneNote: "Takes you and what you gathered to the dungeon's entrance, in a few seconds.",
			worn: "You're wearing it.",
			inBag: "In your bag.",
			found: "Somebody found it in a lost bag.",
			soldOut: "Nothing left for today.",
			noneSmith: "You carry no weapons, shields or armor to sell.",
			noneShop: "You carry no rings, amulets or potions to sell.",
			freesPlace: "You carry {$count}. Selling one frees its place on your belt.",
		},
		carried: "You carry {$count}. Free places: {$free} of {$places}.",
		compare: {
			swordNone: "You have no sword right now.",
			armorNone: "You have no armor right now.",
			shieldNone: "You have no shield right now.",
		},
		reasons: {
			"no-coins": "You don't have enough coins.",
			full: "You can't carry any more.",
			whole: "No need: it has no damage.",
			owned: "It's what you're wearing.",
			nothing: "You have nothing for this.",
			hand: "Choose a hand.",
			mythic: "There is only one like it in the world, and no coins are worth it.",
			busy: "You already have a job.",
			unfinished: "It isn't finished yet.",
			standing: "Only for people with a good name in town.",
		},
		jobs: {
			none: "There are no more jobs today. The board changes every day.",
			handIn: "It's finished. This is the place to hand it in.",
			giveUp: "Give up the job",
			giveUpNote: "The Guild will think less of you, but missing the last day is worse.",
			ask: "Take this job?",
			askNote:
				"{$name}, for {$pay} coins. {$due} If you miss it, the Guild will think less of you.",
			take: "Take it",
			askGiveUp: "Give up the job?",
			askGiveUpNote: "The Guild will think less of you, and today's board won't offer it again.",
			drop: "Give it up",
			keep: "Keep it",
		},
		askNew: "Buy it?",
		confirm: "Buy it",
		cancel: "Better not",
	},
	/** The moment the glow that gathers loot joins the character. */
	glow: {
		title: "A small golden glow",
		joins: "It comes up to you, circles you once and stays.",
		gathers:
			"It gathers the crystals and gems that fall, so you can keep fighting. Equipment is yours to pick up.",
		full: "If something does not fit in your bag, it blinks red and leaves it there.",
		go: "Go on together",
	},
	/** How a playthrough begins: the gift of a god, and then the Guild. */
	beginning: {
		altar: {
			beheld:
				"An altar with no name. Its candles belong to everyone. Its potions, to whoever has none and can't pay.",
			alms: ".input {$count :number}\n.match $count\none {{Somebody left a potion here. It's for whoever has none and can't pay. Today, that's you.}}\n* {{Somebody left {$count} potions here. They're for whoever has none and can't pay. Today, that's you.}}",
		},
		gate: "Nobody goes down until their name is in the book. The Guild is the house right next door, to the right.",
		/** What each god says with the gift, and how they send a new character to the Guild. */
		gods: {
			tyr: {
				gives: "A promise takes two hands to hold. I only have one, so take this.",
				sends:
					"The register comes first. Let your name be written at that counter: that is giving your word too.",
			},
			neith: {
				gives: "I made it ready while I waited for you. It makes no noise.",
				sends: "Register at the counter. No hurry, but no detours.",
			},
			kagutsuchi: {
				gives: "Here, it's still warm! And now you carry a spark of mine inside.",
				sends:
					"Go and register at the counter. And don't touch the papers, all right? They're paper.",
			},
			athena: {
				gives: "I chose it with you in mind. Thinking first is fighting too.",
				sends:
					"Register at the counter before anything else. Those who go down without a plan don't come up.",
			},
			thor: {
				gives: "HA! Hold on tight! Yes, it's heavy. That's the point!",
				sends: "Now, to the counter! You register, and then we break things!",
			},
			hermes: {
				gives: "Light, fast and... let's say it belonged to somebody.",
				sends: "Drop by the counter and register. I told them you were coming. Well, almost.",
			},
			pollux: {
				gives: "This is for your hands. The rest you already have.",
				sends:
					"Go to the counter and register. Say your name with your head up, like before a fight.",
			},
			skadi: {
				gives: "It comes from my mountain. It's cold. You'll get used to it.",
				sends: "Go to the counter. Register. Then, down.",
			},
			illapa: {
				gives: "A sling, and the thunder that goes with it. Whirl it before you let go.",
				sends: "Register at the counter before it rains. And it will rain.",
			},
			hecate: {
				gives: "Three roads, and none of them is the right one. So I give you all three.",
				sends: "One road goes to the counter. Register. The other two are mine.",
			},
			shu: {
				gives:
					"A ring that rides the air and comes back, and a gust, so that they do not. Breathe before you use them.",
				sends: "The counter first. Register. Then go down slowly: there is air there too.",
			},
			pachamama: {
				gives:
					"Take a scepter, a good shield and a stone of mine. With that and patience, everything grows.",
				sends: "Go and register at the counter. I will be under your feet all the way.",
			},
			amaterasu: {
				gives:
					"A golden ring, which goes away and comes back as I do, and a ray of my light. Where you go, nobody has seen the dawn.",
				sends: "Register at the counter, please. The day is long, and it has only begun.",
			},
			morrigan: {
				gives: "A sword and a drop of venom. I have already seen what you do with them.",
				sends: "Go to the counter and register. I saw your name written there this morning.",
			},
			hades: {
				gives: "A trident, a skull and someone to go with you. Treat them well: they are on loan.",
				sends: "Your name has to be in the book on that counter. Not in mine. Mine can wait.",
			},
			ogun: {
				gives: "Iron for your arms, and a nail for whoever stays far away. I forged them both.",
				sends: "Go to the counter and register. I already cleared the road.",
			},
			cernunnos: {
				gives: "A horn and a scepter from a branch that fell by itself. Blow, and see who comes.",
				sends: "Go to the counter and register. The wolf can wait outside. It says it will not.",
			},
			odin: {
				gives:
					"A spear and a stone with a word on it. What the word says, the next one to step on it will know.",
				sends: "Go to the counter and write your name. Slowly. Names are the oldest runes.",
			},
			loki: {
				gives:
					"A dagger, which is real, and a mask, which is more real. The third gift is behind you. No? Pity.",
				sends: "Go to the counter and register. With your own name, just this once.",
			},
			hephaestus: {
				gives:
					"A hammer. The handle is ash, the head is mine. If it breaks, bring it back. It won't break.",
				sends: "Register at the counter. And look at the hinge on the door. That's how it's done.",
			},
			poseidon: {
				gives:
					"A trident. It has three points, because one was never enough for me. The sea goes with it.",
				sends: "Go to the counter and register. It is a long way from the sea. Everything here is.",
			},
		},
		gift: {
			title: "The gift of {$god}",
			right: "In your right hand.",
			left: "In your left hand.",
			both: "In both your hands.",
			bag: "In your bag.",
			chest: "In the chest at home: your bag is full.",
			spell: "You can already cast it.",
			go: "Got it",
			thanks: "Give thanks",
		},
		welcome: {
			writes: "Your name? Good. In ink, so you are in the book now. This is yours.",
			bag: "It holds {$count} things.",
			potions:
				".input {$count :number}\n.match $count\none {{{$count} potion}}\n* {{{$count} potions}}",
			belt: "Already on your belt.",
			job: "Your first job, already accepted. Hand it in here, at this counter.",
			key: "The key to your home",
			home: "Across the square, to the south. It is where you sleep, pray and keep your things.",
			leave: "Done",
		},
		/** The same welcome, for whoever begins at the entrance of the dungeon. */
		below: {
			writes: "You are in the Guild's book.",
			job: "Crystals and job: both to the Guild.",
			home: "South of the square. Sleep and pray there.",
		},
		/** What a new character reads before anything else. */
		arrival: {
			title: "Your first day",
			guild: {
				name: "Register at the Guild",
				about: "You are in it already: use the counter. Nobody goes down without it.",
			},
			dungeon: {
				name: "Go down to the dungeon",
				about: "It is right next door. Gather crystals and come back to sell them.",
			},
			rest: {
				name: "Rest at home",
				about: "Sleep in your bed, and pray so your god writes down what you learned.",
			},
			go: "Got it",
		},
		/** What a new character has to do next. */
		errands: {
			guild: "Register at the counter of the Guild",
			dungeon: "Go down to the dungeon",
			home: "Go back home and pray",
		},
		next: "What comes next: {$errand}.",
	},
	/** The screen where the god of a playthrough is chosen. */
	fighting: {
		last: "Previous god",
		next: "Next god",
		magic: "Branch of magic",
		choose: "Choose",
		chance: "Let chance choose",
		leave: "Leave",
		sure: "Choose {$god}?",
		keep: "No",
		confirm: "Yes",
		start: "Start",
		levels: { easy: "Easy", normal: "Normal", hard: "Hard" },
	},

	/** The gods. What each blessing says is what it does in a fight today. */
	gods: {
		tyr: {
			name: "Týr",
			who: "The god of war and of promises. He gave his right hand to keep one.",
			blessing: "A well-timed block returns more damage.",
		},
		neith: {
			name: "Neith",
			who: "The goddess of the hunt and of the loom. She knows how to wait.",
			blessing:
				"Your hits are stronger on a foe that hasn't noticed you, and even more with dexterity.",
		},
		kagutsuchi: {
			name: "Kagutsuchi",
			who: "The god of fire. He was already burning when he was born.",
			blessing:
				"You start with Fireball, and your charged attack sets foes on fire. Fire spreads to foes close by, and burns more with magic.",
		},
		athena: {
			name: "Athena",
			who: "The goddess of war with a plan. She wins before the fight.",
			blessing:
				"Hold your ground without walking or rolling: your armor stops more, and blocking costs less stamina.",
		},
		thor: {
			name: "Thor",
			who: "The god of thunder. Where his hammer lands, the storm answers.",
			blessing:
				"Your heavy hits stun: charged ones, the slow ones of a big weapon and the last of each combo.",
		},
		hermes: {
			name: "Hermes",
			who: "The god of roads, messages and thieves. He never stands still.",
			blessing:
				"Roll through an attack and your next hit is stronger. You have to land it right away.",
		},
		pollux: {
			name: "Pollux",
			who: "The god of fists. He shares eternal life with his brother Castor, every other day.",
			blessing: "From the third hit in a row on, every hit gives you stamina back.",
		},
		skadi: {
			name: "Skadi",
			who: "The goddess of winter. She lives alone on her mountain, and likes it.",
			blessing: "You start with Shard. Your ice slows foes, and you hit slowed foes harder.",
		},
		illapa: {
			name: "Illapa",
			who: "The god of lightning and rain. His sling splits the sky.",
			blessing:
				"You start with Echo. Your echoes and your lightning jump to the foes near the first one.",
		},
		hecate: {
			name: "Hecate",
			who: "The goddess of magic and of crossroads. She has three faces and the keys to everything.",
			blessing:
				"You start with a staff and two spells. A spell different from the last one hits harder and costs less mana.",
		},
		shu: {
			name: "Shu",
			who: "The god of the air. He holds up the sky so that everyone has room to breathe.",
			blessing: "You start with Gust. A foe you push against a wall or a pillar is stunned.",
		},
		pachamama: {
			name: "Pachamama",
			who: "The earth itself. She feeds whoever walks on her and holds up the mountains.",
			blessing: "You start with Rock. Blocking a hit makes your next earth spell stronger.",
		},
		amaterasu: {
			name: "Amaterasu",
			who: "The goddess of the sun. She once hid in a cave, and she knows what a world without light is.",
			blessing:
				"You start with Ray of Light. Beating a foe with light gives you back stamina and mana.",
		},
		morrigan: {
			name: "Morrigan",
			who: "The goddess of battle and of fate. Her crows arrive before the fight does.",
			blessing: "You start with Venom Dart. Poisoned foes take more damage from you.",
		},
		hades: {
			name: "Hades",
			who: "The god of those who are no longer here. He keeps an orderly house and never forgets a name.",
			blessing: "You start with Skeleton Warrior. Each foe that falls near your allies heals them.",
		},
		ogun: {
			name: "Ogún",
			who: "The god of iron, of the forge and of those who work with their hands. He opens the roads.",
			blessing:
				"You start with a heavy sword. Each foe past the first that one swing reaches makes that swing stronger.",
		},
		cernunnos: {
			name: "Cernunnos",
			who: "The god of the forest and of everything that runs in it. He wears antlers, and speaks only when he has listened.",
			blessing:
				"You start with Wolf. A foe that one of your animals is fighting takes more damage from you.",
		},
		odin: {
			name: "Odin",
			who: "The god of runes and of those who want to know. He gave an eye for a drink of wisdom, and says it was cheap.",
			blessing:
				"You start with Blast Rune. A foe that one of your runes has reached takes more damage from your next hit.",
		},
		loki: {
			name: "Loki",
			who: "The god of tricks, and of those who would rather not be found. He swears that everything told about him is a lie.",
			blessing:
				"You start with Decoy. Your hits are stronger on a foe that is busy with somebody else, or that has lost sight of you.",
		},
		hephaestus: {
			name: "Hephaestus",
			who: "The god of the forge and of well-made things. He limps, he grumbles, and he has never signed bad work.",
			blessing:
				"You start with Enchanted Edge. While your weapon is enchanted it does not wear, and each foe you beat repairs it a little.",
		},
		poseidon: {
			name: "Poseidon",
			who: "The god of the sea and of those who cannot sit still. He gets angry fast, and it passes just as fast. Like waves.",
			blessing:
				"You start with Water Jet. Hitting a soaked foe gives you back a little mana, every so often.",
		},
		back: "Go back",
	},
	/** What the Guild's jobs ask for. */
	jobs: {
		hunt: "Hunt {$count} {$name}",
		crystals:
			".input {$count :number}\n.match $count\none {{Bring out {$count} crystal}}\n* {{Bring out {$count} crystals}}",
		depth: "Reach floor {$floor}",
		due: "Day {$day} is the last one to hand it in.",
		dueToday: "Today is the last day to hand it in.",
		done: "Done",
		count: "{$done} of {$count} so far.",
		floor: "So far you got to floor {$floor}.",
		/** The job as the pause shows it, away from the Guild. */
		page: {
			open: "Jobs",
			title: "Jobs and requests",
			guild: "From the Guild",
			none: "You have none. The Guild's board changes every day.",
			stranger: "To take jobs, sign up at the Guild first.",
			outbreak: "It is for the outbreak on floor {$floor}.",
			king: "It is to win back floor {$floor}.",
			left: ".input {$count :number}\n.match $count\none {{{$count} day left.}}\n* {{{$count} days left.}}",
			handIn: "It's done: get paid at the Guild's counter.",
		},
	},
	/** What the town thinks of the character, always in words. */
	standing: {
		label: "Reputation",
		bad: "Nobody trusts you",
		neutral: "They barely know you",
		good: "You have a good name",
		excellent: "The town admires you",
		prices: {
			bad: "Prices up: nobody trusts you",
			good: "Prices down: you have a good name",
			excellent: "Best prices: the town admires you",
		},
	},
	/** The controls, each taught in a line when it is first needed. */
	lessons: {
		walk: "Walk",
		attack: "Attack",
		block: "Hold to guard",
		dodge: "Roll",
		item: "Drink a potion",
		swap: "Change what's on your belt",
		pick: "Pick up what you can use. What you leave waits until you leave the dungeon.",
	},
	controls: {
		title: "Controls",
		move: "Move",
		attack: "Right hand (hold to charge)",
		block: "Left hand",
		dodge: "Dodge, or use",
		run: "Run",
		item: "Use what's on your belt",
		swap: "Change what's on your belt",
		map: "Map of the floor",
		pause: "Pause",
		stick: "Left stick",
	},
	map: {
		open: "Map",
		title: "Map of floor {$floor}",
		explored:
			".input {$count :number}\n.match $count\none {{{$count} room explored}}\n* {{{$count} rooms explored}}",
		here: "You",
		seen: "Not explored",
		bag: "Your bag",
		sanctuary: "Sanctuary",
		chest: "Chest",
		guardian: "Powerful monster",
		request: "Asked of you",
		stairsDown: "Way down",
		stairsUp: "Way up",
		campfire: "Campfire",
		passage: "Passage",
		back: "Keep playing",
	},
	menu: {
		title: "Paused",
		resume: "Keep playing",
		save: "Save game",
		saved: {
			done: "Game saved.",
			fight: "Finish the fight.",
			busy: "Wait a moment.",
			failed: "The browser refused.",
		},
		leave: "Back to the title",
		leaveTitle: "Leave this trip?",
		leaveNote:
			"You have not saved on this trip yet. If you leave now, you lose what you found and learned.",
		leaveSaved: "You will go back to your last save on this trip. What came after it is lost.",
		day: "Day",
		deepest: "Best floor",
		crystals: "Crystals",
		god: "God",
		noGod: "None yet",
		job: "Job",
		noJob: "None",
		jobDue: "{$name} ({$progress}), until day {$day}",
	},
	attributes: {
		title: "Attributes",
		strength: "Strength",
		endurance: "Endurance",
		dexterity: "Dexterity",
		agility: "Agility",
		magic: "Magic",
		pending: "something new to write at the statue",
	},
	create: {
		/** How a new game begins. */
		ways: {
			create: "Create a character",
			createAbout: "You choose what they are like.",
			quick: "Quick Play",
			quickAbout: "Drawn at random, straight to the dungeon.",
		},
		title: "Create your character",
		note: "This is you for the whole game.",
		begin: "Begin",
		random: "Random",
		previous: "Previous look",
		parts: "Parts of the look",
		open: "Open",
		leave: "Leave",
		choose: "Choose",
		list: "Back to the list",
		turn: "Turn the character",
		sides: {
			down: "Front",
			right: "Right side",
			up: "Back",
			left: "Left side",
		},
	},
	look: {
		hair: "Hairstyle",
		hairColor: "Hair color",
		skin: "Skin color",
		eyes: "Eyes",
		cloth: "Clothing color",
		paint: "Color",
		face: "Face",
		beard: "Facial hair",
		details: "Details",
		mark: "On the face",
		earrings: "Earrings",
		pointedEars: "Pointed ears",
		streak: "White streak",
		noStreak: "White streak, on darker hair",
		hairstyles: {
			tousled: "Tousled",
			cropped: "Cropped",
			curly: "Curly",
			long: "Long",
			ponytail: "Ponytail",
			bald: "No hair",
			buzz: "Buzz cut",
			mohawk: "Mohawk",
			undercut: "Swept over a shaved side",
			parted: "Side part",
			swept: "Swept back",
			afro: "Afro",
			puffs: "Two puffs",
			bun: "Bun",
			bob: "Bob with a fringe",
			cornrows: "Cornrows",
			locs: "Locs",
			braids: "Two braids",
			ringlets: "Long ringlets",
		},

		hairColors: {
			black: "Black",
			"dark-brown": "Dark brown",
			chestnut: "Chestnut",
			brown: "Brown",
			"light-brown": "Light brown",
			red: "Red",
			copper: "Copper",
			blond: "Blond",
			ash: "Ash blond",
			platinum: "Platinum",
			salt: "Salt and pepper",
			gray: "Gray",
			white: "White",
			crimson: "Crimson",
			pink: "Pink",
			violet: "Violet",
			blue: "Blue",
			teal: "Teal",
			green: "Green",
		},

		skins: {
			pale: "Pale",
			rosy: "Rosy",
			ivory: "Ivory",
			light: "Light",
			peach: "Peach",
			golden: "Golden",
			tan: "Tan",
			olive: "Olive",
			copper: "Copper",
			bronze: "Bronze",
			brown: "Brown",
			umber: "Umber",
			mahogany: "Mahogany",
			dark: "Dark",
			cocoa: "Cocoa",
			ebony: "Ebony",
		},

		eyeColors: {
			brown: "Brown",
			hazel: "Hazel",
			green: "Green",
			blue: "Blue",
			gray: "Gray",
			black: "Black",
			amber: "Amber",
			violet: "Violet",
			crimson: "Red",
		},

		faces: {
			classic: "Classic",
			big: "Big eyes",
			calm: "Calm",
			almond: "Almond eyes",
			dots: "Dot eyes",
			fierce: "Fierce",
			brows: "Thick brows",
			closed: "Closed eyes",
			smile: "Smile",
			serious: "Serious",
			square: "Wide jaw",
		},
		beards: {
			none: "None",
			stubble: "Stubble",
			moustache: "Moustache",
			goatee: "Goatee",
			beard: "Short beard",
			"long-beard": "Long beard",
		},
		marks: {
			none: "Nothing",
			blush: "Blush",
			lips: "Painted lips",
			"scar-eye": "Scar over the eye",
			glasses: "Glasses",
			patch: "Eye patch",
		},
		dyes: {
			"scarlet-gold": "Scarlet and gold",
			"green-silver": "Green and silver",
			"blue-bronze": "Blue and bronze",
			"yellow-black": "Yellow and black",
			blue: "Blue",
			green: "Green",
			red: "Red",
			purple: "Purple",
			cream: "Cream",
			black: "Black",
			gray: "Gray",
			white: "White",
			brown: "Brown",
			orange: "Orange",
			yellow: "Yellow",
			sky: "Sky blue",
			pink: "Pink",
		},
	},
} as const;
