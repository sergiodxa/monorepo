/**
 * The texts of the town's economy in English: the bank, the artisans, the homes, the blessings, the letters
 * and news of the adventurers, and the name of every species.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { SPECIES_TEXTS } from "../styles/en";

export default {
	/** Why something cannot be done. */
	reasons: {
		"no-coins": "You don't have enough, savings included.",
		nothing: "There is nothing here for that.",
		busy: "One thing at a time.",
		owned: "There is no better home than yours.",
		unfinished: "It isn't ready yet.",
		limit: "The bank won't lend that much.",
		behind: "Catch up on what you owe first.",
		parts: "You are missing some of the parts.",
		skill: "They haven't learned to make that yet.",
		level: "You have never reached that floor.",
		material: "That isn't made of this.",
		unvisited: "You have to get there on foot first.",
		mythic: "There is only one like it in the world, and no coins are worth it.",
		full: "Your bag is full.",
	},
	keepers: {
		bank: {
			name: "Leonor",
			greeting: "Your coins sleep here. They sleep better than you do.",
			saved: "Counted, noted and locked away.",
			taken: "Here you are. Count it, I won't be offended.",
			bought: "I have no idea what it's for. I'll take it.",
			lent: "Sign here. And here. And don't fall down there.",
			paid: "One line less in my book. It's my favorite sound.",
			moved: "The keys are yours. The dust was already there.",
			refused: "The numbers say no. I only read them out.",
		},
		smith: {
			name: "Bruno",
			greeting: "Bring me parts and tell me what you want. I'll do the hitting.",
			ordered: "I'll make it as if I had to carry it.",
			ready: "It came out better than the drawing.",
			reforged: "I've never had scales like these on the anvil.",
			refused: "The forge doesn't run on good intentions.",
		},
		armorer: {
			name: "Celina",
			greeting: "Stand up straight. I'm measuring you, not greeting you.",
			ordered: "Come back when I say. Before that, I bite.",
			ready: "Try it on. If it pinches, that's you.",
			refused: "I measured your purse too. It's small.",
		},
		jeweler: {
			name: "Anselmo",
			greeting: "Look with your eyes. Hands are for paying.",
			ordered: "Small things take long. That's why they're small.",
			ready: "Hold it up to the light. Now breathe.",
			refused: "It shines. You can't afford the shine.",
		},
	},
	/** The banks below ground, which lend dearer the more dangerous their place is. */
	below: {
		city: {
			name: "The city's bank",
			greeting: "The same savings as in town. Loans cost a little more: this is a dungeon.",
			interest: "More than in town, because of the danger.",
		},
		zone: {
			name: "The banker",
			greeting:
				"I keep a part of what comes in and what goes out. Look around you, and tell me it's unfair.",
			interest: "More than in any other bank: nobody lends in a place as dangerous as this.",
		},
	},
	bank: {
		tabs: {
			savings: "Savings",
			sell: "Sell",
			debts: "Loans",
			home: "Home",
		},
		saved: "Saved: {$coins}",
		depositAll: "Save everything",
		depositHalf: "Save half",
		withdrawAll: "Take out everything",
		withdrawHalf: "Take out half",
		depositNote: "What is in the bank stays safe, even if you fall.",
		withdrawNote: "From your savings to your pocket. If you fall, what you carry stays below.",
		depositFee: "Keeping it here costs {$fee}. {$left} go to your savings.",
		withdrawFee: "Taking it out here costs {$fee}. {$left} go to your pocket.",
		sellNote: "The bank buys anything, for less than a shop.",
		nothingToSell: "Your bag has nothing to sell.",
		askSell: "Sell it to the bank?",
		askSellNote: "{$name}, for {$price} coins. The bank doesn't sell anything back.",
		sell: "Sell it",
		noLoans:
			"You don't owe anything. If you ever fall short for a piece on sale, the bank can lend you the rest.",
		borrow: "Loan: {$name}",
		borrowNote: "You put in {$own} and the bank lends {$lent}.",
		terms:
			".input {$weeks :number}\n.match $weeks\none {{You pay back {$total} next week.}}\n* {{You pay back {$total}: {$installment} a week, for {$weeks} weeks.}}",
		pledge: "If you miss three payments in a row, the bank takes the piece back.",
		homeSafe: "The bank never takes your home.",
		askBorrow: "Buy it with a loan?",
		sign: "Sign",
		equipmentLoan: "Loan for a piece",
		homeLoan: "Loan for your home",
		payWeek: "{$loan}: pay a week",
		payLate: "{$loan}: catch up",
		payAll: "{$loan}: pay it all",
		owed: "You owe {$owed}. The next payment, {$coins}, is on day {$day}.",
		late: "{$coins} are late. Pay here, or the Guild takes it from your crystals.",
		askPay: "Pay it?",
		askPayNote: "{$price} coins. You carry {$coins} and have {$savings} saved.",
		pay: "Pay",
	},
	guild: {
		kept: "The Guild keeps {$coins} for what you owe.",
		debt: "You owe the Guild {$coins} for carrying you out.",
		payDebt: "Pay your debt",
		debtNote: "They take it from your crystals.",
		contain: "Outbreak on floor {$floor}: {$name}",
		king: "Floor {$floor}, taken: {$name}",
		kingNote:
			"It took the whole floor, and won't leave by itself. It waits before the stairs down, and its rooms fill again until it falls.",
		containNote:
			"Too many of them, all on that floor. Take the job, and they'll be there until its last day unless you clear them.",
	},
	/** The homes, and what each one gives. */
	homes: {
		room: "Borrowed room",
		cottage: "Cottage",
		house: "House",
		"large-house": "Large house",
		mansion: "Mansion",
		yours: "Yours",
		chest: "Chest for {$count}.",
		rest: "{$percent}% more stamina and mana.",
		blessings:
			".input {$count :number}\n.match $count\none {{{$count} blessing a day.}}\n* {{{$count} blessings a day.}}",
		yard: "A yard.",
		buy: "Move: {$name}",
		buyWithLoan: "With a loan: {$name}",
		lend: "The bank lends {$lent} and you put in {$own}.",
		best: "There is no better home than yours. Enjoy it.",
		ask: "Move here?",
		askNote: "{$name}, for {$price} coins. {$gives}",
		move: "Move",
	},
	blessings: {
		title: "A blessing for the next trip",
		note: "Choose one. It lasts until you come back, and tomorrow the statue offers others.",
		vigor: "More stamina",
		focus: "More mana",
		edge: "You hit harder",
		ward: "Your gear wears more slowly",
		insight: "You learn more",
		later: "Not today",
		taken: "For your next trip: {$name}.",
	},
	commissions: {
		tabs: {
			smith: "Weapons",
			armorer: "Armor",
			jeweler: "Jewelry",
		},
		type: "What: {$value}",
		material: "Made of: {$value}",
		floor: "Made for floor {$floor}",
		properties: "Properties: {$count}",
		choose: "You choose: {$value}",
		none: "nothing yet",
		picked: "Chosen",
		change: "Change",
		back: "Go back",
		typeNote: "What you want made.",
		materialNote: "Better materials hit harder and last longer.",
		floorNote: "A piece for a deeper floor is stronger and costs more.",
		propertiesNote: "More properties take more parts, days and coins.",
		chooseNote: "You choose up to {$count}. The rest is up to the artisan.",
		learns: "Artisans learn from each commission, and look after those who come back.",
		order: "Order it",
		parts: "It takes: {$list}.",
		part: "{$name} {$held}/{$count}",
		days: "It will be ready on day {$day}.",
		ask: "Order this piece?",
		askNote: "{$name}, for {$price} coins paid now. {$parts} {$days}",
		collect: "Pick it up",
		collectNote: "It's finished and paid for.",
		waiting: "Day {$day}",
		reforge: "Forge again: {$name}",
		reforgeNote: "It takes the shape of any other weapon, and keeps everything else.",
		reforgeAsk: "Forge it again?",
		reforgeAskNote:
			"It turns into: {$name}, for {$price} coins. You can change it again whenever you want.",
		reforgeDo: "Forge it",
	},
	letters: {
		title: "Letters",
		none: "No letters yet. People write to those with a good name.",
		from: "{$name}, day {$day}",
		unread: "New",
		close: "Put them away",
		/** Beside the letters in the pause. */
		unreadCount: "{$count} new",
		outbreak: "Floor {$floor}: outbreak of {$many}.",
		king: "Floor {$floor}: taken by a {$one}.",
		rare: "Floor {$floor}: {$one} of another color.",
		wanderer: "Floor {$floor}, only on day {$day}: {$one}.",
	},
	/** All of Tiamat, over her bars and in the notice of her defeat. */
	queen: { name: "Tiamat", title: "the Queen of Dragons" },
	/** What each boss is called after its name. It tells the kind of creature, and stays true on any floor. */
	guards: {
		minotaur: "the Minotaur of the Labyrinth",
		arachne: "the Venom Weaver",
		hydra: "the Hydra of Many Heads",
		talos: "the Bronze Giant",
		fenrir: "the Wolf of the Long Winter",
		fafnir: "the Dragon of the Treasure",
		typhon: "the Dragon Who Carries a Volcano",
		leviathan: "the Dragon of the Deep Sea",
		lindorm: "the Serpent of the First Snow",
		nidhogg: "the Dragon Who Gnaws the Root",
		ladon: "the Keeper of the Golden Apples",
		"goblin-king": "who rules with a horn",
		lich: "who never lets the bones rest",
		"rat-king": "who squeals and is never alone",
		"slime-king": "who is many at once",
		"wasp-queen": "who sends the whole swarm at once",
		"toad-king": "who falls from above",
		"triton-king": "who gives the waves their orders",
		"orc-king": "who walks ahead of everybody",
		"imp-king": "who laughs from the other side of the room",
		"wight-king": "who brings the winter along",
		"harpy-queen": "who screams before the dive",
		"lamia-queen": "who never lets go",
		"lizardman-king": "who hides behind a shell",
		"oni-king": "who breaks the floor with a laugh",
		ifrit: "the Lord of Fire",
		gnome: "the Lord of Earth",
		sylph: "the Lady of the Air",
		undine: "the Lady of the Water",
		jokul: "the Lord of Ice",
		raiju: "the Beast of the Thunder",
		erebus: "the Lord of Shadow",
		lucero: "the Star of the Morning",
		"tiamat-red": "the head that burns the floor",
		"tiamat-blue": "the head that sweeps the hall with water",
		"tiamat-white": "the head that freezes what it breathes on",
		"tiamat-black": "the head that bites out of the dark",
		"tiamat-green": "the head that sows poison",
	},
	/** How an adventurer hints at the last blow a boss leaves its trophy for. */
	trophies: {
		minotaur:
			"Asterion, the Minotaur, only bows to a blow that was held back first. Charge the last one, and see what it leaves you.",
		arachne:
			"Arachne never lets go of her mantle, except for whoever dances with her. Land the last hit right as you come out of a roll.",
		hydra:
			"No blade ever got the best piece of Lerna, the Hydra. They say she leaves it to magic. Keep some mana for the end.",
		talos:
			"Talos has a nail in his heel that holds everything in. From the front you'll never see it. End him from behind.",
		fenrir:
			"Nothing bites Fenrir harder than his own bite. Give him the last one back. And if you hold nothing to do it with, roll through it and hit at once.",
		fafnir:
			"Fafnir never fears whoever waits for him to finish. Hit him the last time while he breathes in, and he will respect you.",
		typhon:
			"Typhon has carried a volcano on his back since they threw it at him. Give him a blow as heavy as that one: charge the last.",
		leviathan:
			"Nobody ever caught Leviathan standing still. Land the last hit right as you come out of a roll, wet as you are.",
		lindorm:
			"Lindorm leaves the old skin behind, and it only opens along the back. End it from there.",
		nidhogg:
			"Nidhogg has gnawed that root for so long that no steel scares him. Magic does. Keep some mana for the end.",
		ladon:
			"One of Ladon's heads always watches you. Hit it the last time when they are all busy, about to bite.",
	},
	/** What an adventurer says of a boss that is back: how it fights from half of its life on. */
	bosses: {
		minotaur: {
			same: "Asterion, the Minotaur, is back on floor {$floor}, as you left him: at half his life he will bring the ceiling down.",
			furious:
				"Asterion, the Minotaur, is back on floor {$floor}, with an axe this time. At half his life he swings and swings. Wait until he tires.",
		},
		arachne: {
			same: "Arachne is back on floor {$floor}. At half her life she calls her brood and climbs up, like before. Watch the shadow.",
			furious:
				"Arachne is back on floor {$floor}, and hungrier. At half her life she lunges again and again. Save your stamina for it.",
		},
		hydra: {
			same: "Lerna, the Hydra, is back on floor {$floor}. At half her life she calls her eels and spits three times, like before.",
			furious:
				"Lerna, the Hydra, is back on floor {$floor}, with every head awake. At half her life her breath crosses the room. Don't stay in front.",
		},
		talos: {
			same: "They lit Talos again on floor {$floor}. At half his life he calls the imps and his fists burn in a line, like before.",
			furious:
				"They lit Talos again on floor {$floor}, and he leaks. At half his life he runs and leaves fire behind him. Let him find a wall.",
		},
		fenrir: {
			same: "Fenrir is back on floor {$floor}. At half his life he howls for his pack and hides in the dark, like before.",
			furious:
				"Fenrir is back on floor {$floor}, with the chain broken. At half his life he bites without a pause and breathes ice.",
		},
		fafnir: {
			same: "Fafnir is back on floor {$floor}. At half his life he calls two whelps, and breathes cold and venom, like before.",
			furious:
				"Fafnir is back on floor {$floor}, and in a rage. At half his life his breaths come one after another. Wait until he tires.",
		},
		typhon: {
			same: "Typhon is back on floor {$floor}. At half his life the volcano on his back wakes up, like before.",
			furious:
				"Typhon is back on floor {$floor}, and in a rage. At half his life his fists come three in a row, the last one the widest. Hit him after it.",
		},
		leviathan: {
			same: "Leviathan is back on floor {$floor}. At half its life the water turns and pulls you to its jaws, like before.",
			furious:
				"Leviathan is back on floor {$floor}, and in a rage. At half its life it comes up twice in a row and sends the tide. After that, it rests.",
		},
		lindorm: {
			same: "Lindorm is back on floor {$floor}. At half its life it closes a ring of ice around you, like before. Get out of the middle.",
			furious:
				"Lindorm is back on floor {$floor}, and in a rage. At half its life it crosses the room three times without a stop. Wait for the third.",
		},
		nidhogg: {
			same: "Nidhogg is back on floor {$floor}. At half his life he brings the night, like before. Light helps.",
			furious:
				"Nidhogg is back on floor {$floor}, and in a rage. At half his life he bites twice and the roots go after you. Keep moving until they end.",
		},
		ladon: {
			same: "Ladon is back on floor {$floor}. At half his life a garden grows around you and the apples fall, like before.",
			furious:
				"Ladon is back on floor {$floor}, and in a rage. At half his life five heads bite one after another, and then they tangle. That is your moment.",
		},
	},
	/** What an adventurer says about a floor they know. */
	news: {
		outbreak:
			"I saw {$many} on floor {$floor}. Too many of them. The Guild may pay you to clear it, but hurry: nobody knows how long it will last.",
		king: "Don't expect a quiet walk on floor {$floor}: a {$one} took it. The rooms fill again behind you, and nobody gets to the stairs down without beating it.",
		rare: "There's one {$one} of another color on floor {$floor}. Those always leave a part and a good crystal.",
		wanderer:
			"The {$one} will be on floor {$floor} on day {$day}, and only that day. Beat it and you keep a good piece of equipment and a large crystal.",
	},
	/** What an adventurer says of a kind that keeps away, after the character hunted a lot of it. */
	scarce: {
		alone:
			"You hunted so many {$many} that the rest keep out of sight. Give it a few days and they'll be back.",
		fed: "I hardly see any {$many} since you hunted so many. Now there are {$food} everywhere, with nobody to eat them. It won't last long.",
	},
	/** What an adventurer says as they bring back something of a lost bag. */
	returned: {
		"adventurer-1":
			"This was for sale, and I've seen you wear it a hundred times: {$item}. Take it. You owe me nothing.",
		"adventurer-2":
			"I recognized something of yours in a shop: {$item}. I already paid for it. Next time, draw a map to your bag.",
		"adventurer-3":
			"Somebody was selling this, and it's yours: {$item}. Take it. A lost bag costs enough already.",
		waiting:
			"I've got something of yours: {$item}. But your bag is full. Make some room and it's yours.",
	},
	travel: {
		home: "Go home safely",
		homeNote: "You arrive in town with everything you carry.",
		down: "Go down to the city on floor {$floor}",
		ask: "Leave now for {$price} coins?",
	},
	notices: {
		returned: "{$name} gave you back: {$item}.",
		kept: "{$name} is keeping this until your bag has room: {$item}.",
		rescuePaid: "The Guild took {$coins} coins from your savings.",
		rescueOwed: "You owe the Guild {$owed} coins.",
		rescueBoth: "The Guild took {$coins} coins from your savings, and you owe it {$owed}.",
		paid: "The bank collected this week's {$coins} coins. You still owe {$left}.",
		settled: "The bank collected the last payment. That loan is paid.",
		missed:
			"You couldn't pay the bank, and people trust you less. You are {$coins} coins late: pay them at the bank.",
		lastChance:
			"You couldn't pay the bank again. Take it the {$coins} coins that are late: if you miss one more payment, it takes your piece back.",
		seized:
			"You missed three payments, and the bank took back the piece you bought with its loan. That loan is over.",
		ready: "{$name} finished your commission. Pick it up at the workshop.",
		letters:
			".input {$count :number}\n.match $count\none {{You have a new letter in the pause.}}\n* {{You have {$count} new letters in the pause.}}",
		freed: "The floor is free. Nobody else comes, and the stairs down are open.",
		contained: "You ended the outbreak. This floor is quiet again.",
	},
	/** The name of every species, alone and in a group, with its gender where the language has one. */
	species: {
		skeleton: { one: "skeleton", many: "skeletons", gender: "n" },
		archer: { one: "archer", many: "archers", gender: "n" },
		bat: { one: "bat", many: "bats", gender: "n" },
		guard: { one: "guard", many: "guards", gender: "n" },
		wolf: { one: "wolf", many: "wolves", gender: "n" },
		goblin: { one: "goblin", many: "goblins", gender: "n" },
		"goblin-archer": { one: "goblin archer", many: "goblin archers", gender: "n" },
		spider: { one: "spider", many: "spiders", gender: "n" },
		treant: { one: "treant", many: "treants", gender: "n" },
		sprite: { one: "sprite", many: "sprites", gender: "n" },
		wasp: { one: "giant wasp", many: "giant wasps", gender: "n" },
		hunter: { one: "hunter", many: "hunters", gender: "n" },
		eel: { one: "eel", many: "eels", gender: "n" },
		drowned: { one: "drowned soldier", many: "drowned soldiers", gender: "n" },
		crab: { one: "crab", many: "crabs", gender: "n" },
		siren: { one: "siren", many: "sirens", gender: "n" },
		jelly: { one: "jellyfish", many: "jellyfish", gender: "n" },
		golem: { one: "golem", many: "golems", gender: "n" },
		salamander: { one: "salamander", many: "salamanders", gender: "n" },
		imp: { one: "imp", many: "imps", gender: "n" },
		"smith-shade": { one: "shade of a smith", many: "shades of smiths", gender: "n" },
		turret: { one: "turret", many: "turrets", gender: "n" },
		"ice-wolf": { one: "ice wolf", many: "ice wolves", gender: "n" },
		fallen: { one: "fallen adventurer", many: "fallen adventurers", gender: "n" },
		wisp: { one: "wisp", many: "wisps", gender: "n" },
		"frost-archer": { one: "frost archer", many: "frost archers", gender: "n" },
		wight: { one: "wight", many: "wights", gender: "n" },
		bellringer: { one: "bellringer", many: "bellringers", gender: "n" },
		"lantern-moth": { one: "lantern moth", many: "lantern moths", gender: "n" },
		"quarry-ram": { one: "quarry ram", many: "quarry rams", gender: "n" },
		"geode-mole": { one: "geode mole", many: "geode moles", gender: "n" },
		"prism-heron": { one: "prism heron", many: "prism herons", gender: "n" },
		"dial-tortoise": { one: "dial tortoise", many: "dial tortoises", gender: "n" },
		"marble-dancer": { one: "marble dancer", many: "marble dancers", gender: "n" },
		"hollow-shepherd": { one: "hollow shepherd", many: "hollow shepherds", gender: "n" },
		guardian: { one: "floor guardian", many: "floor guardians", gender: "n" },
		minotaur: { one: "Asterion", many: "Asterions", gender: "n" },
		arachne: { one: "Arachne", many: "Arachnes", gender: "n" },
		hydra: { one: "Lerna", many: "Lernas", gender: "n" },
		talos: { one: "Talos", many: "Taloses", gender: "n" },
		fenrir: { one: "Fenrir", many: "Fenrirs", gender: "n" },
		fafnir: { one: "Fafnir", many: "Fafnirs", gender: "n" },
		typhon: { one: "Typhon", many: "Typhons", gender: "n" },
		leviathan: { one: "Leviathan", many: "Leviathans", gender: "n" },
		lindorm: { one: "Lindorm", many: "Lindorms", gender: "n" },
		nidhogg: { one: "Nidhogg", many: "Nidhoggs", gender: "n" },
		ladon: { one: "Ladon", many: "Ladons", gender: "n" },
		forerunner: { one: "forerunner", many: "forerunners", gender: "n" },
		...SPECIES_TEXTS,
		"goblin-king": { one: "goblin king", many: "goblin kings", gender: "n" },
		lich: { one: "lich", many: "liches", gender: "n" },
		"rat-king": { one: "rat king", many: "rat kings", gender: "n" },
		"slime-king": { one: "slime king", many: "slime kings", gender: "n" },
		"wasp-queen": { one: "wasp queen", many: "wasp queens", gender: "n" },
		"toad-king": { one: "toad king", many: "toad kings", gender: "n" },
		"triton-king": { one: "triton king", many: "triton kings", gender: "n" },
		"orc-king": { one: "orc king", many: "orc kings", gender: "n" },
		"imp-king": { one: "imp king", many: "imp kings", gender: "n" },
		"wight-king": { one: "wight king", many: "wight kings", gender: "n" },
		"harpy-queen": { one: "harpy queen", many: "harpy queens", gender: "n" },
		"lamia-queen": { one: "lamia queen", many: "lamia queens", gender: "n" },
		"lizardman-king": { one: "lizardman king", many: "lizardman kings", gender: "n" },
		"oni-king": { one: "oni king", many: "oni kings", gender: "n" },
		ifrit: { one: "Ifrit", many: "Ifrits", gender: "n" },
		gnome: { one: "Gnome", many: "Gnomes", gender: "n" },
		sylph: { one: "Sylph", many: "Sylphs", gender: "n" },
		undine: { one: "Undine", many: "Undines", gender: "n" },
		jokul: { one: "Jokul", many: "Jokuls", gender: "n" },
		raiju: { one: "Raiju", many: "Raijus", gender: "n" },
		erebus: { one: "Erebus", many: "Erebuses", gender: "n" },
		lucero: { one: "Lucero", many: "Luceros", gender: "n" },
		"tiamat-red": {
			one: "red head of Tiamat",
			many: "red heads of Tiamat",
			gender: "n",
		},
		"tiamat-blue": {
			one: "blue head of Tiamat",
			many: "blue heads of Tiamat",
			gender: "n",
		},
		"tiamat-white": {
			one: "white head of Tiamat",
			many: "white heads of Tiamat",
			gender: "n",
		},
		"tiamat-black": {
			one: "black head of Tiamat",
			many: "black heads of Tiamat",
			gender: "n",
		},
		"tiamat-green": {
			one: "green head of Tiamat",
			many: "green heads of Tiamat",
			gender: "n",
		},
	},
};
