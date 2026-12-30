/**
 * What the people of the town tell of the foes below, in English: how each one begins, and what neighbors
 * and adventurers say of a floor, a weakness, a resistance or an immunity.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	neighbor: {
		floor: {
			first: "My cousin saw {$many} on floor {$floor}. Bigger than the church, by the sound of it.",
			second: "There are {$many} on floor {$floor}. I can hear them from my house.",
			third: "Want to see {$many}? Try floor {$floor}. I'll stay here.",
		},
		weak: {
			first: "My cousin has met {$many}, and swears they can't stand {$type}.",
			second: "All {$many} are terrified of one thing: {$type}.",
			third: "For {$many}, try {$type}. It worked for my cousin.",
		},
		resists: {
			first: "My cousin says {$many} hardly feel {$type}.",
			second: "With {$many}, {$type} won't do much. Everybody says so.",
			third: "They take {$type} like it's nothing, those {$many}.",
		},
		immune: {
			first: "With {$many}, {$type} does nothing. Nothing at all.",
			second: "Those {$many} swallow {$type} and ask for more. My cousin saw it.",
			third: "You can throw {$type} at {$many} all day. Not a scratch.",
		},
	},
	adventurer: {
		floor: {
			first: "I've seen {$many} on floor {$floor}.",
			second: "There are {$many} on floor {$floor}. Be careful.",
			third: "If you're looking for {$many}, go down to floor {$floor}.",
		},
		weak: {
			first: "The {$one} can't stand {$type}. I've tried it.",
			second: "Up against {$many}? Use {$type} and don't think twice.",
			third: "Against {$many}, take {$type}. It never fails.",
		},
		resists: {
			first: "Fighting {$many}? Save {$type} for something else.",
			second: "The {$many} down there take {$type} very well. Bring something else.",
			third: "I tried {$type} on {$many}. It hardly did a thing.",
		},
	},
	things: {
		slash: "a sharp edge",
		pierce: "a good point",
		blunt: "a heavy hammer",
		fire: "fire",
		ice: "ice",
		lightning: "lightning",
		wind: "wind",
		earth: "earth",
		light: "light",
		darkness: "darkness",
		water: "water",
		energy: "energy",
	},
	openers: {
		neighbors: {
			"neighbor-1": {
				first: "In my day everybody knew this.",
				second: "Write this down. My memory's fine.",
			},
			"neighbor-2": {
				first: "You hear all sorts while you knead.",
				second: "Somebody who came for bread told me.",
			},
			"neighbor-3": {
				first: "It's a secret! Don't tell my mom.",
				second: "I know something you don't!",
			},
			"neighbor-4": {
				first: "I haven't slept since I heard this.",
				second: "I'm not going down to check.",
			},
			"neighbor-5": {
				first: "Come here, you'll want to hear this.",
				second: "The whole town knows this one.",
			},
			"neighbor-6": {
				first: "Water the flowers and you hear everything.",
				second: "I heard it at church, so it must be true.",
			},
			"neighbor-7": {
				first: "I've measured this. Twice.",
				second: "It came with a customer. I kept it.",
			},
			"neighbor-8": {
				first: "Lean in. This is a small secret.",
				second: "I took a good look at this one.",
			},
		},
		adventurers: {
			"adventurer-1": "I'm not exaggerating this time.",
			"adventurer-2": "I have it marked on my map.",
			"adventurer-3": "This one cost me an armor.",
			"adventurer-4": "Write it down, it'll be on the test.",
			"adventurer-5": "I'll tell you while the bread cools.",
			"adventurer-6": "This one's free.",
			"adventurer-7": "If you'll allow me some advice.",
			"adventurer-8": "Listen.",
			"adventurer-9": "I saw it myself! With my eyes open!",
			"adventurer-10": "It's in chapter six.",
			"adventurer-11": "The wind told me. Well, I was there too.",
			"adventurer-12": "Listen closely, my dear.",
			"adventurer-13": "You see everything in a good light.",
			"adventurer-14": "The raven saw it first.",
			"adventurer-15": "Several people confirmed it. They're gone now.",
			"adventurer-16": "I learned it clearing the road.",
			"adventurer-17": "Monday ran away, but I looked.",
			"adventurer-18": "This deserves a stone.",
			"adventurer-19": "For once, this is true.",
			"adventurer-20": "I measured it twice.",
			"adventurer-21": "I saw it from the bow.",
		},
	},
};
