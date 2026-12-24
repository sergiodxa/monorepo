/**
 * The texts of the character's growth in English: the levels, the skills with what earned each one, the
 * missions of the gods, and what the statue at home says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** The window of the statue at home, and the page with everything that has grown. */
	statue: {
		title: "The statue of {$god}",
		alone: "Your statue",
		next: "Continue",
		/** What a screen reader hears instead of the arrows. */
		same: "{$letter}, and growing",
		rose: "from {$before} to {$after}",
	},
	sheet: "Level and skills",
	level: "Level {$level}",
	/** The pause menu: the layer in progress, and the ones behind it. */
	layer: "Attributes of this level",
	past: "Level {$level}, finished",
	skills: "Skills",
	noSkills: "None yet. Your god gives one with each level.",
	/** What the statue says after writing the experience, by god. */
	close: {
		tyr: "{$attribute}: one more fight and I will write another letter.",
		neith: "{$attribute}: one thread more, and the letter changes.",
		kagutsuchi: "{$attribute} is about to catch. Feed it!",
	},
	/** The way down when the level does not reach further. */
	gate: {
		title: "The Guild stops you here",
		note: "From floor {$floor} on, you need to be level {$level}. Your god knows how to get there.",
	},
	/** The menu line that says what the mission still needs. */
	needs: {
		title: "Your god's mission",
		score: "Take one attribute to a D",
		tyr: "Return attacks just in time, with a shield or a short weapon in your other hand: {$done} of {$count}",
		neith: "Hit foes that have not seen you: {$done} of {$count}",
		kagutsuchi: "Beat foes with fire or spells: {$done} of {$count}",
		godless: "Choose a god in the church",
		taken: "It waits on floor {$floor}",
		ready: "Pray at your statue: your god wants to ask you something",
		won: "Done. Pray at your statue to go up a level",
	},
	/** The first time the feat is done. */
	feat: {
		tyr: "Týr has seen you hold your ground.",
		neith: "Neith has seen you wait.",
		kagutsuchi: "Kagutsuchi has seen your fire.",
	},
	mission: {
		again: "The mission is lost too. Pray to try it again.",
		accept: "I accept",
		later: "Not yet",
		tyr: {
			title: "The champion",
			offer:
				"There is a champion on floor {$floor} who has never lost a duel. I gave them my word that somebody would come. Will you keep it for me?",
			rules: "Beat the champion. If you walk out of the duel, you lose it.",
			later: "A promise made in a hurry is worth little. Come back when you mean it.",
			accepted: "Then it is promised. The champion waits for you on floor {$floor}.",
			here: "The champion is on this floor.",
			began: "The champion salutes you. The duel begins.",
			won: "The champion falls. Pray at home: Týr has something to write.",
			lost: {
				fallen: "You fell in the duel. Týr: “You kept your word. Get up, and give it again.”",
				fled: "You left the duel. Týr: “I lost a hand and I stayed. Come back when you can stay.”",
				left: "You left the duel. Týr: “I lost a hand and I stayed. Come back when you can stay.”",
			},
		},
		neith: {
			title: "The prey",
			offer:
				"On floor {$floor} there is a creature like no other. It leaves tracks, but only for those who look. Shall we see if you know how to look?",
			rules:
				"Follow its tracks from the entrance and beat it. It can get away twice. If you leave the floor, the trail goes cold.",
			later: "I am in no hurry. The one who hurries is the prey.",
			accepted: "Go slowly. The first tracks are at the entrance of floor {$floor}.",
			here: "Follow the prey's tracks.",
			began: "You are on its trail.",
			track: "Fresh tracks. They lead that way.",
			moved:
				".input {$left :number}\n.match $left\n0 {{It got away. It only has this hiding place left.}}\n* {{It got away, and left new tracks.}}",
			won: "The prey falls. Pray at home: Neith has something to write.",
			lost: {
				fallen:
					"You fell on the hunt. Neith: “The prey was hunting you. Now you know how it feels.”",
				escaped: "The prey got away for good. Neith: “You made noise. Let us start again.”",
				left: "The trail went cold. Neith: “A thread you let go of has to be picked up from the start.”",
			},
		},
		kagutsuchi: {
			title: "The trial by fire",
			offer:
				"On floor {$floor} there is a whole group waiting to burn. No sword, no arrows. Only magic! Do you dare?",
			rules: "Beat all of them with spells and fire. If a weapon of yours hits one, you lose.",
			later: "Oh. Well, I will be here. Burning, as always.",
			accepted: "Yes! Floor {$floor}. Leave the steel asleep and wake the fire!",
			here: "The trial is on this floor. Magic only.",
			began: "The trial begins. Only magic counts.",
			won: "Nothing but ashes. Pray at home: Kagutsuchi has something to write.",
			lost: {
				fallen: "You fell in the trial. Kagutsuchi: “The fire went out. Fires can be lit again!”",
				weapon: "You used a weapon. Kagutsuchi: “I said fire! What was that piece of iron for?”",
				fled: "You left the trial. Kagutsuchi: “Fire does not run. Well, it does. But forward!”",
				left: "You left the trial. Kagutsuchi: “Fire does not run. Well, it does. But forward!”",
			},
		},
	},
	/** The new level, asked at the statue. */
	praying: {
		"adventurer-1": {
			first:
				"I promised Týr I wouldn't exaggerate today. I'm apologizing ahead of time, just in case.",
			second: "Týr lost a hand keeping his word. I told people I lost two, and look.",
		},
		"adventurer-2": {
			first: "Quieter. Neith doesn't answer right away. She says the wait is part of the answer.",
			second:
				"I bring her a thread for every floor I finish drawing. She almost has enough for a net.",
		},
		"adventurer-3": {
			first:
				"One candle before each trip. When I'm back, I put it out. Today I came to put it out.",
			second: "Kagutsuchi talks enough for both of us. That's why we get along.",
		},
	},
	rise: {
		title: "A new level",
		tyr: "You kept your word, and I keep mine. Shall I close this page and open another?",
		neith: "The cloth is finished. Shall I cut it and set up a new one?",
		kagutsuchi: "You are too big for this fire. Shall we light a larger one?",
		note: "Your attributes start again from I and are worth twice as much. What you have now stays with you, but it stops growing.",
		confirm: "Go up a level",
		later: "Keep growing here",
		done: "The Guild lets you go down to floor {$floor} now.",
		skill: "New skill: {$name}",
		unique: "Unique skill: {$name}",
		noSkill: "Your god has no skill left to give you. You have them all.",
	},
	/** What earned the skill, in the voice of each god. */
	deeds: {
		tyr: {
			magic: "You trusted your spells the way others trust their shield.",
			melee: "I saw you raise your weapon a thousand times. It is part of your arm now.",
			bow: "You kept your distance, and your aim kept its word.",
			hurt: "They wounded you, and you were still standing. I know what that costs.",
			surrounded: "They surrounded you, and you did not look for the door.",
			dodged: "You let the blow pass and stayed in the fight. That takes courage too.",
			guarded: "You held your shield high. What stands behind a good shield is a promise.",
			unseen: "You struck before they knew. I would have given warning. You are not me.",
			deep: "You went further down than I asked of you.",
			stronger: "You chose the ones stronger than you. That is how it is done.",
			fought: "You fought, day after day. It has no song, and it is worth the most.",
		},
		neith: {
			magic: "You wove one spell after another, and I saw the pattern.",
			melee: "Your weapon came and went like a shuttle on the loom.",
			bow: "Each arrow was a thread drawn tight. I liked watching you.",
			hurt: "They tore you many times. A mended cloth is stronger along the seam.",
			surrounded: "You let them close in around you. From the middle, one sees all the threads.",
			dodged: "They reached for you, and you were no longer there.",
			guarded: "You waited behind your shield for the exact moment. You know how to wait.",
			unseen: "They never saw you. That is hunting.",
			deep: "You followed the thread down to where few have followed it.",
			stronger: "You chose the difficult prey. The others teach nothing.",
			fought: "One stitch, and another, and another. That is how everything is made.",
		},
		kagutsuchi: {
			magic: "Spells, spells and more spells! You remind me of myself.",
			melee: "You hit so much that the steel came out red-hot. I noticed!",
			bow: "Arrows! They fly well. With fire on them they would fly better.",
			hurt: "They hurt you, and you burned brighter. I was born that way.",
			surrounded: "They all came at you at once. More firewood!",
			dodged: "You move like a flame. Nobody can catch one with their hands.",
			guarded: "You stopped everything they threw at you. Like a good oven.",
			unseen: "They did not see you coming. A spark is not seen either, until it is late.",
			deep: "You went down to where there is hardly any air. And you were still lit!",
			stronger: "You went for the big ones. The big ones burn for longer!",
			fought: "You did not go out for a single day. That is what matters.",
		},
		secret: {
			tyr: "You did something nobody asked of you, and nobody else has done. This is only yours.",
			neith: "There was a hidden thread in you. You found it on your own.",
			kagutsuchi: "What was that?! I had never seen anything like it. Take this. It is only yours.",
		},
	},
	/** What the god hints at, some mornings, about each unique skill. */
	hints: {
		tyr: {
			"last-flame": "The one with one breath left fights without fear of losing it.",
			oath: "I know somebody who never turned their back on a fight. Not one. I still talk about them.",
			"void-step":
				"There are great enemies who fell without ever learning what their rival felt like.",
			echo: "They told me of a giant beaten with a beginner's trick, repeated without shame.",
			met: "Something about you has changed. I will not say what until it is time.",
		},
		neith: {
			"last-flame": "The last thread, when it is about to break, holds more than all the others.",
			oath: "A cloth made without ever letting go of the shuttle has no knots. I have seen very few.",
			"void-step": "The largest web catches nothing if what crosses it is air.",
			echo: "With the first stitch one learns, a mountain can be tied down.",
			met: "There is a new color in your cloth. Keep weaving, and you will see it.",
		},
		kagutsuchi: {
			"last-flame":
				"Have you seen a candle about to go out? Just before, it burns like never before!",
			oath: "I have never left a fire half burned. Have you?",
			"void-step": "Smoke crosses any wall, however big, and nobody has ever hit it.",
			echo: "The smallest spark is enough for the largest forest. No need for anything else!",
			met: "You smell of smoke! And I did not do it. Something is lit in there.",
		},
	},
	/** Shown when Last Flame saves the character. */
	saved: "The last flame does not go out. You are still standing.",
	names: {
		"deep-well": { name: "Deep Well", effect: "You have more mana." },
		"clear-spring": { name: "Clear Spring", effect: "Your mana comes back faster." },
		"quick-tongue": { name: "Quick Tongue", effect: "Your chants are shorter." },
		"living-ember": { name: "Living Ember", effect: "Your spells are stronger." },
		"quick-hands": { name: "Quick Hands", effect: "You strike faster." },
		"final-cut": {
			name: "Final Cut",
			effect: "The last hit of a long combo is critical.",
		},
		"kind-edge": { name: "Kind Edge", effect: "Your weapons wear more slowly." },
		"true-flight": { name: "True Flight", effect: "Your arrows are stronger." },
		"light-string": { name: "Light String", effect: "You draw the bow faster." },
		"gritted-teeth": {
			name: "Gritted Teeth",
			effect: "While you are wounded, everything costs you less stamina.",
		},
		"mended-seams": {
			name: "Mended Seams",
			effect: "Your armor and your shield wear more slowly.",
		},
		"quick-sip": { name: "Quick Sip", effect: "You drink potions faster." },
		"many-hands": {
			name: "Many Hands",
			effect: "You hit harder for each foe near you.",
		},
		"rooted-feet": {
			name: "Rooted Feet",
			effect: "When you are surrounded, you recover sooner from a hit.",
		},
		riposte: {
			name: "Riposte",
			effect: "After dodging an attack just in time, your next hits are critical for a moment.",
		},
		"light-feet": { name: "Light Feet", effect: "Rolling costs you less stamina." },
		"long-roll": { name: "Long Roll", effect: "You roll further." },
		"firm-arm": { name: "Firm Arm", effect: "Blocking costs you less stamina." },
		"patient-hand": {
			name: "Patient Hand",
			effect: "It is easier to block just in time.",
		},
		"second-wind": {
			name: "Second Wind",
			effect: "Blocking just in time gives you stamina back.",
		},
		"soft-step": { name: "Soft Step", effect: "Foes hear you from closer." },
		"cold-start": {
			name: "Cold Start",
			effect: "You hit harder when a foe has not seen you.",
		},
		"fire-keeper": { name: "Fire Keeper", effect: "Camps treat one more wound." },
		"night-eyes": { name: "Night Eyes", effect: "You see further in the dark." },
		"long-road": { name: "Long Road", effect: "Running costs you less stamina." },
		"giant-slayer": {
			name: "Giant Slayer",
			effect: "You hit harder against strong foes and bosses.",
		},
		unshaken: {
			name: "Unshaken",
			effect: "Blocking strong foes and bosses costs you less stamina.",
		},
		"open-lungs": { name: "Open Lungs", effect: "You have more stamina." },
		"steady-breath": { name: "Steady Breath", effect: "Your stamina comes back faster." },
		"quick-study": { name: "Quick Study", effect: "You learn more from each fight." },
		"spare-loop": { name: "Spare Loop", effect: "One more potion fits on your belt." },
		"last-flame": {
			name: "Last Flame",
			effect: "Once on each trip, you survive the wound that would make you fall.",
		},
		oath: {
			name: "Oath",
			effect: "Your charged attack grows for as long as you hold it standing still.",
		},
		"void-step": {
			name: "Void Step",
			effect: "You roll through foes, and leave them open.",
		},
		echo: { name: "Echo", effect: "Sometimes your spells are cast twice." },
	},
} as const;
