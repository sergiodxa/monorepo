/**
 * What the adventurers of the Guild say in English: the ones who come and go between the town and the
 * places below, with what each prays for before their own god.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import below from "./below/en";
import lost, { without } from "./lost/en";
import stories from "./stories/en";

export default {
	/** The story of each one, chapter by chapter. */
	stories,
	without,
	lost,
	below,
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
		"adventurer-11": {
			name: "Nilo",
			first:
				"Feel that? A draft. Down there the wind always comes from somewhere, and I want to know where.",
			second:
				"Push them against a wall. The wind does half of the work, and the wall does the rest.",
			third: "The kite? I'm practicing. One day it'll fly on floor twenty, with no sky at all.",
		},
		"adventurer-12": {
			name: "Saturnina",
			first: "Potatoes don't hurry, and neither do I. And look: there are always potatoes.",
			second: "Let them hit the shield, dear. Then it's your turn, with both feet well planted.",
			third: "The first sip goes to the ground. It was here before us, and it gets thirsty too.",
		},
		"adventurer-13": {
			name: "Haru",
			first: "I clean lamps. People say it's dull work, and then they ask me for one.",
			second:
				"The ones who got up from their graves can't stand the light. Point it at them and don't blink.",
			third: "Good morning! It's always a good morning. Some of them only need polishing.",
		},
		"adventurer-14": {
			name: "Maeve",
			first:
				"Every poison is a medicine with bad manners. Most of mine have learned to say please.",
			second: "Poison them and take a step back. Patience hits harder than I do.",
			third: "The raven isn't mine. We work together.",
		},
		"adventurer-15": {
			name: "Zoilo",
			first:
				"I'm a gravedigger. My neighbors are very quiet, and they never ask to borrow anything.",
			second: "Let your dead walk in front. The worst part is already behind them.",
			third: "I know them all by name. When I don't, I ask. They have time.",
		},
		"adventurer-16": {
			name: "Dayo",
			first: "Ogún opens the roads. I only sweep up after him. There's plenty to sweep.",
			second:
				"A heavy sword is slow, so wait until there are three of them. Then it's fast enough.",
			third: "Your sword, the hinge, the cooking pot: all of it is iron. Wish it a good morning.",
		},
		"adventurer-17": {
			name: "Olwen",
			first: "This one is called Monday. It got tired on Monday, and I've been carrying it since.",
			second: "Let the wolf go first and hit whoever it bites. The wolf does the polite part.",
			third: "I count them every night. If I get the same number twice, I go to sleep.",
		},
		"adventurer-18": {
			name: "Einar",
			first:
				"I carve the milestones. This one says 'four floors to the inn'. There is no inn. It cheers people up.",
			second:
				"Put the rune under them, not in front of them. Then hit them while they are still reading.",
			third: "My spelling is bad, but it's in stone, so now it's the right spelling.",
		},
		"adventurer-19": {
			name: "Lope",
			first:
				"I'm an actor. Down there I play the part of somebody who isn't there. I get wonderful reviews.",
			second:
				"Leave your copy where they can see it, and walk around. Nobody looks at the wings during a show.",
			third:
				"This mask? It was my grandfather's. No. I bought it. No. Let's say it was my grandfather's.",
		},
		"adventurer-20": {
			name: "Melina",
			first:
				"It's a bird. It's brass. It sings every hour, or when it feels like it. I'm working on that.",
			second:
				"Light the edge as they come, not before. Then hurry: it won't stay lit while you admire it.",
			third: "If it squeaks, it wants oil. If it doesn't squeak, it wants attention. People too.",
		},
		"adventurer-21": {
			name: "Marina",
			first:
				"I grew up on a boat. There's no sea in the dungeon, and that scares me. So I bring a fish.",
			second: "Do as the waves do: in, hit, and back out. Nobody has ever beaten a wave.",
			third:
				"When you don't know what to do, float. My grandpa taught me that. It works on land too.",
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
			first: "The church is the coolest place in the city. Skadi likes it.",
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
		"adventurer-11": {
			first: "Shu holds up the sky all day long. I only ask him to hold up a kite for a minute.",
			second: "I left him a feather. When I turned around it was gone. I take that as a good sign.",
		},
		"adventurer-12": {
			first:
				"I give Pachamama the first of everything: the first potato, the first sip, the first word.",
			second:
				"I'm not asking for anything today. Today I came to say thank you. That's praying too.",
		},
		"adventurer-13": {
			first:
				"Amaterasu shut herself in a cave once, and the whole world went dark. I understand her very well.",
			second:
				"I brought her a mirror, well polished. She doesn't need it. I do: I see somebody in it who came out.",
		},
		"adventurer-14": {
			first: "The Morrigan already knows how it ends. I only ask her not to be in a hurry.",
			second: "I never ask her who. It would be rude, and she might tell me.",
		},
		"adventurer-15": {
			first:
				"Hades isn't cruel. He keeps a tidy house, and he likes people to say goodbye properly.",
			second:
				"I ask him how some of them are. He doesn't answer. With him, that means they're fine.",
		},
		"adventurer-16": {
			first: "Ogún, this is the hammer I told you about. Look how well it came out.",
			second: "I don't ask him for the road to be easy. I ask him for it to be open.",
		},
		"adventurer-17": {
			first:
				"Cernunnos asked me how the flock was before asking about me. That's how I know it's really him.",
			second: "Monday prays too. It mostly chews the candle, but he says it counts.",
		},
		"adventurer-18": {
			first: "Odin corrects my runes. He could have said so before I finished the stone.",
			second: "I asked him for wisdom. He asked me which eye. I said I'd think about it.",
		},
		"adventurer-19": {
			first:
				"Loki says I was wonderful last night. I didn't perform last night. I think he means it, though.",
			second: "I confessed a lie to him. He asked me to tell it again, slower.",
		},
		"adventurer-20": {
			first: "Hephaestus doesn't answer prayers. He answers questions, if they're about gears.",
			second:
				"I showed him the bird. He turned it over, looked for a while, and tightened one screw. I nearly cried.",
		},
		"adventurer-21": {
			first: "I asked Poseidon for a calm sea. He says a calm sea is boring.",
			second: "I brought him a fish as a gift. He gave it back to me, alive. Now it has a name.",
		},
	},
};
