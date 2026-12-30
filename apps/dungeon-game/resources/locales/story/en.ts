/**
 * The texts of the dungeon and its story in English: the strata, the places, the only life of a
 * hardcore character, and everything heard about the one who went before.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** The one who went before. No line says whether they are a man or a woman. */
	name: "Noa",
	title: "The one who went before",
	/** The strata, and what the Guild says of the one that comes next. */
	strata: {
		caves: {
			name: "The caves",
			rule: "It gets dark down there. Look twice before each step.",
		},
		forest: {
			name: "The buried forest",
			rule: "Things hide in the grass, and the spores take your breath away.",
		},
		ruins: {
			name: "The flooded ruins",
			rule: "Water slows you down. And never stand in it near lightning.",
		},
		forge: {
			name: "The forge of the deep",
			rule: "It is hot. In heavy armor, every move costs you more.",
		},
		frozen: {
			name: "The frozen underworld",
			rule: "With that cold you recover slowly. Rest before you need it.",
		},
		abyss: {
			name: "The Abyss",
			rule: "Two dreams at once, and nobody has drawn a map.",
		},
	},
	/** What the button does beside each thing of the dungeon. */
	prompts: {
		merchant: "See what they sell",
		repairer: "Have your gear repaired",
		banker: "See to your savings",
		clerk: "Go to the Guild's counter",
		carrier: "Ask about a trip",
		shelter: "Rest and treat your wounds",
		inn: "Sleep until morning",
		shrine: "Pray or leave an offering",
		fallen: "Search the fallen adventurer",
		grave: "Look at the grave",
		carving: "Read the carving",
		note: "Read the note",
		teller: "Listen",
		barricade: "Read what the barricade says",
		"abyss-door": "Touch the door",
		guardian: "Talk to Noa",
		lost: "Go to them",
		remains: "Look closer",
		awaited: "Talk to them",
		trace: "Look at what they left",
		hurt: "Go to them",
		animal: "Calm it",
		circle: "Touch the circle",
		feast: "Eat with everybody",
		"lair-door": "Touch the sealed door",
		pick: "Pick it up",
	},
	notices: {
		shut: "The doors closed behind you.",
		unshut: "The doors are open again.",
		stratum: "Floor {$floor}. {$name}.",
		safe: "Floor {$floor}. It is quiet here, and there are people.",
		city: "Floor {$floor}. A city, with its lamps lit.",
		boss: "Something very large is breathing in this room.",
		mountFound:
			"Siesta, the capybara, trusts you. Standing still with no enemy awake, the dodge button gets you on and off.",
		mountFled: "Your capybara took fright and ran off. It waits in the next place without fights.",
		mountBack: "Your capybara is back.",
		golden: "A golden slime! Hunt it down before it sinks.",
		bossGone: "The stairs are free. It will be back in some days.",
		trophy: "That was the blow it was waiting for. It left you its trophy: {$item}.",
		setPiece: "It left a piece of its set: {$item}.",
		sheltered: "You rested. Not a wound left.",
		blessed: "{$god} walks with you until you are home.",
		blessedOwn: "{$god} knew you at once. The blessing is stronger until you are home.",
		unblessed: "Home again. The blessing of the road stays behind.",
		searched: "They have nothing left.",
		found: "They were carrying {$item}. They would want you to have it.",
		poisoned: "The poison burns in your chest. Your stamina is draining.",
		doorShut: "It is warm, like something asleep. It does not move.",
	},
	/** The sealed door behind Fafnir, and what lights each of its seals. */
	lair: {
		"lair-key": "Fafnir left a key, and a door with five seals shows in the wall.",
		"seal-lit": "Far away, a seal of the five heads lights up.",
		"lair-shut": "The key fits, but it does not turn. Dark seals: {$left}.",
		"lair-open": "The five seals shine, and the door opens.",
		"tiamat-came": "The circle opens. Five heads come out of it.",
		"tiamat-rose": "Tiamat comes further out of the circle.",
		"tiamat-gone": "The circle took Tiamat away asleep. She will be back in some days.",
	},
	/** Choosing the only life when a playthrough starts, and its end. */
	hardcore: {
		normal: "Normal",
		normalNote:
			"If you fall, the Guild carries you to the church. You lose the bag and what you had not prayed for yet.",
		hardcore: "One life",
		hardcoreNote:
			"If you fall, it is over, and this game never opens again. You may leave a grave behind.",
		skip: "Without the prompts",
		ask: "Only one life. Are you sure?",
		over: "You fell on floor {$floor}, on day {$day}.",
		overNote: "Whoever comes to this same dungeon will find your grave.",
		again: "Start another",
		seed: "Dungeon number",
		seedNote: "The same number gives the same dungeon, with the same graves.",
		grave:
			"Somebody with only one life fell here, on day {$day}. You feel you know the way they walked.",
		graveItem: "What they left: {$item}. You take it, and say thank you.",
	},
	/** The memorial on the wall of the church, with everyone who had only one life and lost it. */
	memorial: {
		title: "The memorial",
		empty:
			"Nobody yet. Whoever falls with only one life is remembered here, even after their game is gone.",
		floor: "Floor {$floor}",
		reached: "Deepest floor",
		fell: "Fell on floor",
		god: "God",
		lived: "Days lived",
		blow: "Fell to",
		dungeon: "Dungeon",
		grave: "A grave",
		old: "The memorial was not here yet. This is all their grave remembers.",
		back: "Step back",
		foe: {
			plain: "{$one}",
			strong: "strong {$one}",
			rare: "{$one} of another color",
			"strong-rare": "strong {$one} of another color",
			champion: "{$one}, champion of its room",
		},
		traps: {
			spikes: "spikes from the floor",
			arrows: "an arrow from the wall",
		},
	},
	/** The story, fragment by fragment, by who tells it or where it is found. */
	fragments: {
		"legend-1": {
			from: "Tomé",
			text: "Noa? Went down with a lamp and a joke. That was years ago. The joke was good.",
		},
		"legend-2": {
			from: "Berta",
			text: "They say Noa got to floor thirty in one trip. They also say Noa was three meters tall. People say things.",
		},
		"legend-3": {
			from: "Ulises",
			text: "Nobody ever got deeper than Noa. Nobody came back less, either.",
		},
		"carving-1": {
			from: "Carved by the fire",
			text: "NOA WAS HERE. The knife slipped on the A.",
		},
		"carving-2": {
			from: "Carved by the fire",
			text: 'NOA, AGAIN. And below: "the soup was my idea".',
		},
		"carving-3": {
			from: "Carved by the fire",
			text: "NOA. Eleven marks, one for each trip. The last one is deeper than the rest.",
		},
		"carving-4": {
			from: "Carved by the fire",
			text: 'NOA. An arrow points down. Next to it: "see you there".',
		},
		"trick-1": {
			from: "A note, folded in four",
			text: "If it charges, step aside and let the wall do the work. Walls never get tired. N.",
		},
		"trick-2": {
			from: "A note under a stone",
			text: "Eat before you are hungry, rest before you are tired. Run before you are brave. N.",
		},
		"trick-3": {
			from: "A note with a drawing",
			text: "This is a map of the room. The big circle is the monster. The small one is me, leaving. N.",
		},
		"trick-4": {
			from: "A note, stained with soup",
			text: "Do not trust chests that hum. This one did not hum. It bit me anyway. N.",
		},
		"trick-5": {
			from: "A note stuck to the wall",
			text: "The veins in the wall light up all at once. I counted: always the same time. Pretty, for reading. N.",
		},
		"trick-6": {
			from: "A note, in careful writing",
			text: "Something big guards the next stairs. If you got this far, you can do it. If not, there is soup in the camp. N.",
		},
		"friend-1": {
			from: "An old porter",
			text: "Noa carried my load for two floors, with a hurt arm. Complained the whole way. Never let go.",
		},
		"friend-2": {
			from: "A cook",
			text: "The soup was mine. Noa told everyone it was theirs. I would let them say it again.",
		},
		"friend-3": {
			from: "Someone who mends boots",
			text: "I still have a pair here with their name. I oil them every winter. Just in case.",
		},
		"friend-4": {
			from: "Ema",
			text: "We came down together, up to here. Noa went on. I had a daughter waiting.",
		},
		"friend-5": {
			from: "Ilan",
			text: "The last time, there were no jokes. They asked me for crystals, the largest I had, and listened to them.",
		},
		"friend-6": {
			from: "Ema",
			text: 'They left me a letter for whoever goes after them. It says: "come and tell me I am wrong".',
		},
		"worry-1": {
			from: "A torn page",
			text: "The crystals beat. All of them, at the same time. The walls too.",
		},
		"worry-2": {
			from: "A torn page",
			text: "I broke one and three monsters came. They were not hunting. They were defending.",
		},
		"worry-3": {
			from: "A torn page",
			text: "This stair was not built by anyone. It grew.",
		},
		"worry-4": {
			from: "A torn page",
			text: "I slept. I dreamed of a forest. In the morning I was in one.",
		},
		"worry-5": {
			from: "A torn page",
			text: "It is not a place. It is asleep.",
		},
		"worry-6": {
			from: "A torn page",
			text: "And the city is on top.",
		},
		"plea-1": {
			from: "Written on a barricade",
			text: "The spikes point down. It is not you I want to stop. N.",
		},
		"plea-2": {
			from: "Written on a barricade",
			text: "If you can read this, go home. Please. There are people who love you there. N.",
		},
		"plea-3": {
			from: "Written on a barricade",
			text: "Walk softly. It hears you in its sleep. N.",
		},
		"plea-4": {
			from: "Written on a barricade",
			text: "I have counted its breaths for years. There are fewer when nobody comes. N.",
		},
		"plea-5": {
			from: "Written on a barricade",
			text: "You are good. I know, because you got here. That is why I am asking you. N.",
		},
		"plea-6": {
			from: "Written on a barricade",
			text: "I am two floors down. I will not let you through. I am sorry. N.",
		},
	},
	/** What the Guild tells, in this order, once it trusts the character. */
	truths: {
		hearts:
			"I trust you now, so I will tell you what we know. The crystals you sell us are the hearts of the monsters. The stronger the monster, the larger its crystal. We buy them all, but we do not like to say what they are.",
		defenders:
			"Have you noticed that you clear a floor, and some days later it is full again? Nobody has ever seen a monster go in. The dungeon makes them in there, to defend itself from us.",
		depth:
			"Monsters are stronger the deeper you go, and it is no accident. The dungeon keeps its best defenders for the bottom. I think there is something down there it wants to protect.",
		dreams:
			"Did you ever wonder why there is a forest, a forge and a floor of ice, all in the same hole? Our oldest book says that the dungeon sleeps, and that each zone is one of its dreams. I used to laugh. Not any more.",
		outbreaks:
			"You know those days when a floor fills up with monsters? We call it an outbreak. The old book says something else: that the dungeon stirred in its sleep.",
		calm: "Do you know why there are cities down there, and nothing attacks them? On those floors the dungeon sleeps so deeply that it does not dream, and without dreams no monsters form. That is why people could stay and live there.",
		armed:
			"Some monsters carry a sword and a shield, and nobody gave them any. I think the dungeon saw the people who went down to fight, and now it dreams of us too.",
		sleeper:
			"This is the last thing I know. The dungeon is alive, and our city is built on top of it. That is why the Guild has ranks and lets few people go down: so as not to wake it. Now you know as much as I do.",
	},
	/** The window where one of them is told. */
	telling: {
		title: "Evaristo tells you a secret ({$number} of {$all})",
		note: "It is written down in your journal.",
	},
	/** The conversations of floor 75. `story.ts` says who speaks each line. */
	scenes: {
		meeting: {
			"line-1": "You walk like someone who read my notes.",
			"line-2": "Noa. In the city they think you are dead.",
			"line-3": "Good. Nobody comes looking for the dead.",
			"line-4":
				"This is all one animal of stone. It is asleep, and what is behind this door is where it dreams.",
			"line-5": "And if it wakes up?",
			"line-6": "The city is on its back. Your bed. The bread. Everyone.",
			"line-7": "So no. Not you, not anybody. Raise your guard: I will not hold back.",
		},
		rematch: {
			"line-1": "You again. I hoped you would have more sense.",
			"line-2": "The door stays shut. Come on.",
		},
		yielding: {
			"line-1": "Enough. Enough. You hit like I used to.",
			"line-2": "All these years holding it shut alone, and I never asked anyone for help.",
			"line-3": "You can ask now.",
			"line-4": "Then take this. It is of no use to me on a chair by the fire.",
			"line-5": "If it stirs, we go down and calm it. The two of us. Deal?",
		},
		opening: {
			"line-1": "The door opens without a sound. Below, the crystals beat a little faster.",
			"line-2": "There is no floor to be seen. It never stopped growing.",
			"line-3": "I am going up. I owe someone a soup.",
		},
	},
	/** What they say in the city, one for each visit. */
	visits: {
		"visit-1": "The light up here is very loud. I will get used to it.",
		"visit-2": "I went to see Ema. She hit me, and then she hugged me. In that order.",
		"visit-3":
			"I left my paper on the board at the Guild, with the others. I said we would go down, you and me. Sign it when you like.",
		"visit-4":
			"Outbreaks reach any floor now. That is the door. When there is one, I take the floors nobody wants.",
		"visit-5": "It turned over last night. The cups shook. Did you feel it?",
		"visit-6": "I do not miss the door. I miss how quiet it was.",
		"visit-7":
			"In the Abyss it dreams two things at once. Do not try to understand it. Look at your feet.",
		"visit-8":
			"I was wrong about one thing: going down is not what wakes it. Going down alone was waking me.",
		"visit-9": "How far did you get? No, wait. Tell me with soup.",
	},
};
