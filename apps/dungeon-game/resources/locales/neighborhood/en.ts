/**
 * What the town says of itself with time, in English: the inn as it grows, the feasts and what each person
 * brings to them, the things somebody collects, and how the character won a fight.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	inn: {
		/** What the closed door says at each stage. */
		door: {
			closed: "The inn is boarded up. Nobody is inside.",
			repairs: "Hammering. Somebody is mending the inn.",
			open: "The inn is open. You already have a bed at home.",
			lit: "Laughter and plates inside. There isn't a free bed tonight.",
		},
		/** What Berta tells, the first time it is at each stage. */
		news: {
			repairs:
				"Seen the old inn? I'm mending it. Whoever comes back hurt from down there needs a bed, and beds I know how to make.",
			open: "I've opened the inn! Everyone you brought home slept there that night. Clean sheets, soup, and no questions.",
			lit: "Look at those windows. Every one lit. At this hour I used to count who was missing. Now I count pillows.",
		},
	},
	feast: {
		board: {
			title: "A feast in the square",
			soon: "It is on day {$day}, and lasts just that day. There is room at the table for everybody.",
			today: "It is today. There is room at the table for everybody.",
		},
		notice: "There is a feast in the square.",
		eaten: {
			potion: "You eat with everybody. Somebody leaves a potion on your belt.",
			coins: "You eat with everybody. Somebody leaves {$coins} coins in your pocket.",
		},
		/** What each neighbor says when they brought nothing for the character's help. */
		own: {
			"neighbor-1": "Forty years of feasts. The bread got burned at the first one, too.",
			"neighbor-2": "The burned edge is on purpose. Say it out loud, so everybody hears.",
			"neighbor-3": "I've eaten three times already! My shield works as a plate, too!",
			"neighbor-4": "I like feasts. There are so many lights that mine is hardly needed.",
			"neighbor-5": "Sit down and eat something. You sleep better on a full stomach.",
			"neighbor-6":
				"I put flowers on the tables. They aren't food. I've had to explain that twice.",
		},
		/** What each person says they brought, because the character helped them. */
		brings: {
			"neighbor-1":
				"I brought quince pie. I hadn't made one in twenty years. You gave me a reason.",
			"neighbor-2": "The big cake is because of you. So is the small one, but I tasted that one.",
			"neighbor-3": "I brought fruit! I picked them for you, one by one! I ate one!",
			"neighbor-4": "I made stew. At night, with nobody around. That's your fault, a little.",
			"neighbor-5": "This stew is for you, for what you did. Have seconds, there's more.",
			"neighbor-6": "I brought a cake with flowers. These ones you can eat. I owed you them.",
			"adventurer-1":
				"I brought a roast I hunted on floor nine. Well, I bought it. But it's for you.",
			"adventurer-2":
				"I marked your place at the table on the map. It's right in front of the cake.",
			"adventurer-3": "I brought good bread. Whoever helps eats first. That's a rule of mine.",
			"adventurer-4": "The fruit is from my people. Each of them gave one, and nobody was missing.",
			"adventurer-5": "The biggest pot I have! What you did for me called for a big pot.",
			"adventurer-6": "I bet you'd come, and won a fish. Half and half, what do you say?",
			"adventurer-7":
				"One brought bread, taking great care not to squeeze it. It's for you. Pardon me.",
			"adventurer-8": "I brought fruit. Cold. It's for you.",
			"adventurer-9": "I helped with the cake! I stirred until they told me to stop! Twice!",
			"adventurer-10": "The stew has a footnote. It says your name, and 'thank you'.",
			"adventurer-11":
				"This fish came in with the wind. Well, a cart brought it. But it was windy.",
			"adventurer-12":
				"I brought potato bread, dear. The first piece is for the earth. The second is yours.",
			"adventurer-13":
				"I brought the roast and hung the lanterns. I wanted you to look good tonight.",
			"adventurer-14": "The fruit is mine. It's only fruit. Only for today.",
			"adventurer-15": "I brought a cake. My neighbors don't eat, so there's more for you.",
			"adventurer-16": "I made the stew in a pot I forged. The pot thanks you, too.",
			"adventurer-17": "I brought fish. Monday wanted to bring grass. We talked it over.",
			"adventurer-18":
				"I carved your name in the bread. I think it has a silent letter. Too late now.",
			"adventurer-19":
				"A roast worthy of the third act! That's where you come in, and everybody claps.",
			"adventurer-20":
				"The fruit turns by itself, look. It didn't need to. But I wanted to make you something.",
			"adventurer-21": "A cake for whoever threw me a line. On a ship, nobody forgets that.",
		},
	},
	keepsakes: {
		menu: {
			accept: "Yes, I'll look for them",
			decline: "Not now",
			note: "There are four, one at a time. They take no room in your bag, and there is no hurry.",
		},
		journal: "{$from} collects",
		bells: {
			goal: "Find a little bell on floor {$floor}",
			found: "A little bell. You have {$found} of {$count}. The next one is on floor {$floor}.",
			last: "The last little bell. {$from} wants all four together.",
			whole: "{$from} pays you {$coins} coins. The little bells now hang from a house.",
			ask: "When I was young, the wind played four little bells on this street. They went below, one by one. Will you help me gather them?",
			accepted: "Thank you. If you hear a little bell down there, you aren't imagining it.",
			declined: "That's all right. They have been quiet for years. They can wait a bit more.",
			waiting: "Sometimes I think I hear one. Then it's a spoon.",
			thanks:
				"All four. I hung them on the house with the blue roof, down on the left. Listen when it's windy.",
		},
		plates: {
			goal: "Find a painted plate on floor {$floor}",
			found: "A painted plate. You have {$found} of {$count}. The next one is on floor {$floor}.",
			last: "The last plate. {$from} wants all four together.",
			whole: "{$from} pays you {$coins} coins. The plates are now on the wall of a house.",
			ask: "My grandmother painted four plates, and somebody used them to carry food into the dungeon. Who takes plates to the dungeon? Will you bring them back?",
			accepted: "Good! If they're dirty, never mind. If they're broken, don't tell me.",
			declined: "Fine. I'll keep serving on boards, like a pirate.",
			waiting: "And my plates? No hurry. But the cake is on a board.",
			thanks:
				"Not one broken! I'm never using them again. They're on the wall of the house up on the left, safe from soup.",
		},
		lamps: {
			goal: "Find a small lamp on floor {$floor}",
			found: "A small lamp. You have {$found} of {$count}. The next one is on floor {$floor}.",
			last: "The last small lamp. {$from} wants all four together.",
			whole: "{$from} pays you {$coins} coins. The small lamps now hang from the apple trees.",
			ask: "The apple trees are very dark at night. There were four small lamps for them, but they were left below, and I don't go below. Would you?",
			accepted: "Really? Thank you. Take your light. Take two.",
			declined: "I understand. I wouldn't go either. That's why I asked.",
			waiting: "I walked by the apple trees last night. Running, but I did.",
			thanks:
				"They're lit, on the apple trees. I walked over there last night. Slowly. It was nice.",
		},
	},
	/** What each neighbor says of how a fight was won, once each. */
	remarks: {
		"neighbor-1": {
			barely:
				"I saw you come back from floor {$floor}. One more wound and they'd have carried you. In forty years I learned not to watch the stairs, and I watched them.",
			unhurt:
				"Not a scratch on floor {$floor}. I only knew one person who did that. They bragged a lot more.",
			together:
				"You fought side by side on floor {$floor}. Good. Nobody draws water from the well with one hand.",
			quick:
				"That business on floor {$floor} took less than filling a bucket. And I fill buckets fast.",
		},
		"neighbor-2": {
			barely:
				"You nearly stayed on floor {$floor}! That's how my first bread came out: on the edge of disaster, but it came out.",
			unhurt:
				"They say nothing touched you on floor {$floor}. I can't even take a tray out without a burn.",
			together:
				"You shared the work on floor {$floor}. Same as at the bakery: one kneads and one minds the oven.",
			quick: "That fast, on floor {$floor}? My dough doesn't even rise in that time.",
		},
		"neighbor-3": {
			barely: "You almost lost on floor {$floor}! And you won anyway! That's the best way to win!",
			unhurt:
				"You didn't get hit once on floor {$floor}! I practice with the pot lid and I hit myself!",
			together: "You fought as a team on floor {$floor}! My shield and I are a team, too!",
			quick:
				"Bam and done, on floor {$floor}! I blinked while they told me and you had already won!",
		},
		"neighbor-4": {
			barely:
				"I heard about floor {$floor}. Don't tell me how close it was. They told me. I didn't sleep.",
			unhurt:
				"Not one wound, on floor {$floor}? So it can be done. It's good to know it can be done.",
			together: "You had somebody by your side on floor {$floor}. That puts my heart at ease.",
			quick: "I'm glad floor {$floor} was quick. Scary things should always be short.",
		},
		"neighbor-5": {
			barely:
				"You barely made it back from floor {$floor}. You're going to bed early tonight. That wasn't a question.",
			unhurt:
				"You came back from floor {$floor} with nothing to bandage. I put the bandages away. I loved putting them away.",
			together: "You looked after each other on floor {$floor}. That way I sleep well, too.",
			quick: "You were done in no time on floor {$floor}. Good. The soup was still warm.",
		},
		"neighbor-6": {
			barely: "Floor {$floor} left you like a flower after hail. Bent, but standing.",
			unhurt: "You went through floor {$floor} like a butterfly among thorns. Not a petal missing.",
			together: "Some flowers only grow beside others. I thought of you all, on floor {$floor}.",
			quick: "Floor {$floor} was a flash of lightning. I was watering, and I still had water left.",
		},
	},
};
