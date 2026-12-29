/**
 * The titles of the foes with a name in English, each as it goes after the name. No text gives the foe a gender.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** The place a title is about, which its text puts after what the foe is there. */
	places: {
		caves: "the Caves",
		mine: "the Mine",
		labyrinth: "the Labyrinth",
		forest: "the Forest",
		marsh: "the Marsh",
		loom: "the Loom",
		ruins: "the Ruins",
		temple: "the Temple",
		reef: "the Hydra's Nest",
		forge: "the Forge",
		rivers: "the Lava Rivers",
		bronze: "the Bronze City",
		frozen: "the Ice",
		crypt: "the Crypt",
		lair: "the Wolf's Lair",
		dragons: "the Dragons' Lair",
		burrow: "the Burrow",
		catacombs: "the Catacombs",
		garden: "the Wild Garden",
		aerie: "the Harpies' Nest",
		swamp: "the Swamp",
		serpents: "the Serpents",
		fortress: "the Orc Fortress",
		gate: "the Gate of Demons",
		castle: "the Cursed Castle",
		mountain: "the Oni Mountain",
	},
	/** What a rival earns by winning twice. */
	second: {
		scourge: "the Scourge of {$god}",
		torment: "the Torment of {$god}",
		terror: "the Terror of {$place}",
		owner: "the Landlord of Floor {$floor}",
		thief:
			".input {$goods :string}\n.match $goods\nweapon {{the Weapon Thief}}\nshield {{the Shield Thief}}\nfocus {{the Relic Thief}}\narmor {{the Armor Thief}}\naccessory {{the Jewel Thief}}\n* {{the Crystal Thief}}",
		twice: "the Two-Time Winner",
		kind: {
			bones: "the Restless",
			beasts: "the Untamed",
			crawlers: "the Patient Trap",
			folk: "the Light-Fingered",
			spirits: "the One Without Tracks",
			stones: "the Unyielding",
		},
	},
	/** What it earns by winning again, greater than the one before. */
	third: {
		nightmare: "the Nightmare of {$god}",
		fearless: "the One Who Defies {$god}",
		ruler: "the Ruler of {$place}",
		last: "the Last Word on Floor {$floor}",
		hoarder: "the One With Full Hands",
		thrice: "the Three-Time Winner",
		undefeated: "the Undefeated",
		kind: {
			bones: "the One Death Sent Back",
			beasts: "the Mouth of the Night",
			crawlers: "the End of the Road",
			folk: "the Pride of Its Kind",
			spirits: "the Voice in the Dark",
			stones: "the Last Wall",
		},
	},
	/** What people say of a foe they ask about: the harm it does, never whom it beat. */
	known: {
		danger: "the Danger of {$place}",
		plague: "the Plague of {$place}",
		shadow: "the Shadow of {$place}",
		avoided: "the One to Avoid",
		chaser: "the Reason to Run",
		kind: {
			bones: "the Sleep Stealer",
			beasts: "the Beast on the Loose",
			crawlers: "the Living Trap",
			folk: "the Toll Collector",
			spirits: "the Ruin of Travelers",
			stones: "the One in the Way",
		},
	},
	/** What a monster is called after so many years where few people arrive. */
	old: {
		unseen: "the One Nobody Saw Arrive",
		ancient: "the One {$age} Centuries Old",
		elder: "the Elder of {$place}",
		alone: "the One Without Visitors",
		memory: "the Memory of Floor {$floor}",
		before: "the One From Before the Stairs",
		sunless: "the One That Forgot the Sun",
		kind: {
			bones: "the One That Outlived Its Grave",
			beasts: "the Gray Fang",
			crawlers: "the One of a Hundred Skins",
			folk: "the White-Haired",
			spirits: "the Oldest Echo",
			stones: "the One Under the Moss",
		},
	},
};
