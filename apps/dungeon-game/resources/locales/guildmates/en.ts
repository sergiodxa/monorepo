/**
 * What the adventurers of the Guild say in English: the ones who come and go between the town and the
 * places below, with what each prays for before their own god.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import lost, { without } from "./lost/en";
import stories from "./stories/en";

export default {
	/** The story of each one, chapter by chapter. */
	stories,
	without,
	lost,
	people: {
		"adventurer-4": {
			name: "Mirta",
			first: "Shield up before the hit. After the hit it's called regret.",
			second:
				"Every fifteen floors, a city. One floor before it, a boss. Count, and nothing surprises you.",
			third:
				"Five of mine went down today. Five came back. It's the only number I ever brag about.",
		},
		"adventurer-5": {
			name: "Bosco",
			first:
				"Below, every five floors, there's a tent where you wake up without a scratch. I bring the soup.",
			second:
				"The hammer's for shields. The spoon's for everything else. People only ask about the hammer.",
			third:
				"Nobody should fight on an empty stomach. Nobody should fight, really. But first, bread.",
		},
		"adventurer-6": {
			name: "Lía",
			first: "Letters, parcels, gossip! The gossip is free, and it always gets there first.",
			second:
				"In the safe zones somebody sells the way home, bag and all. It's nearly cheating. I love it.",
			third:
				"I bet Ragnar ten coins that floor nine was floor three. I've never earned ten coins so fast.",
		},
		"adventurer-7": {
			name: "Tadeo",
			first: "Good day. Forgive the gloves. If I took them off, you'd have to meet my knuckles.",
			second:
				"To hit with your fists you have to get close. It would be rude not to say hello first.",
			third:
				"One never strikes somebody who has fallen. One waits until they get up, and then apologizes.",
		},
		"adventurer-8": {
			name: "Sunna",
			first: "Hot up here.",
			second: "Many of them? Back to a wall. Then they come from the front. Then it's easy.",
			third: "I'm looking for someone. No. Not you.",
		},
		"adventurer-9": {
			name: "Amaru",
			first:
				"I counted four lightning bolts last night! Fermín says I counted them out loud. In my sleep.",
			second: "I've been to floor five! Twice! The second time I even had my eyes open!",
			third:
				"Fermín says never go down alone. Fermín goes down alone. I told him. Now I wash the dishes.",
		},
		"adventurer-10": {
			name: "Casilda",
			first:
				"The harder the monster, the larger its crystal. That isn't a theory yet. It's a price list.",
			second: "Chapter four explains why the walls never move. So far it is one sentence long.",
			third:
				"Footnote: if you find something written down there, read it twice. Somebody was in a hurry.",
		},
	},
	/** What each one prays for, one line and then the other. */
	praying: {
		"adventurer-4": {
			first: "Athena, I'm not asking you for luck. I'm asking you to have them listen to me.",
			second: "I say their names, one by one. It takes longer every year. I like that it does.",
		},
		"adventurer-5": {
			first: "I left Thor a pie. He's a big god. I made it with two crusts.",
			second: "I asked him for less thunder tomorrow. I've got bread rising.",
		},
		"adventurer-6": {
			first: "Quick, before he leaves! Hermes never stays in one place. That's why we get along.",
			second: "I promised him half of a bet. I haven't told him which half.",
		},
		"adventurer-7": {
			first: "Pollux had a brother. One comes here to talk to somebody who understands.",
			second: "Would you mind? One is asking for something, and it is a little embarrassing.",
		},
		"adventurer-8": {
			first: "Skadi's altar is the coolest place in the city.",
			second: "She doesn't talk. I don't either. Good prayer.",
		},
		"adventurer-9": {
			first:
				"Illapa cracks a jar in the sky and that's the rain! I cracked one too. That was just a jar.",
			second: "Shh! I'm asking for a storm. A small one. For practice.",
		},
		"adventurer-10": {
			first: "Hecate has three faces and none of them has finished reading my draft.",
			second: "I ask her which road to take. She lights all three. It's a very thorough answer.",
		},
	},
};
