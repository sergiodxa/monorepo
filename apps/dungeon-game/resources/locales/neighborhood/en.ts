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
			"neighbor-7": "I don't dance. I count who does. You're one short.",
			"neighbor-8": "The first toast is always too quick. I'll wait for the third.",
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
			"neighbor-7": "I baked it to measure. One slice for each, and yours is a finger wider.",
			"neighbor-8": "I brought tiny cakes. They took me all night. Eat them slowly, for your help.",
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
	/** The places somebody opens after being helped below. */
	places: {
		kitchen: {
			owner: "Teo",
			planned:
				"Teo came back with an idea: he wants to cook. In a few days he will open something in the town.",
			opened: "Teo has opened a kitchen, in the upper left of the town.",
			door: {
				"ready-soon": "Pots, and somebody saying “ow”. It is not open yet.",
				away: "A note on the door: “Back in a while. I think. Teo”.",
			},
			note: "It treats one wound. One dish a day.",
			eat: "Eat ({$price} coins)",
			leave: "Not now",
			eaten: "You ate well. One wound less.",
			refusals: {
				whole: "You have no wounds. Teo will keep the dish for when you need it.",
				eaten: "You already ate today. There will be another dish tomorrow.",
				"no-coins": "It costs {$price} coins, more than you have. No hurry.",
			},
			dishes: {
				"1": {
					name: "Lost stew",
					says: "I made it up below, going in circles. It has everything I had in my backpack, except the backpack.",
				},
				"2": {
					name: "Onion soup",
					says: "I was a greengrocer's apprentice for two weeks. I cried through both. But I kept the soup.",
				},
				"3": {
					name: "Potato pie",
					says: "The crust is hard because I was a bricklayer too. Go in from the side.",
				},
				"4": {
					name: "Fish in salt",
					says: "I was a fisherman for one day. This is the fish. I'm joking. It's today's.",
				},
				"5": {
					name: "Omelette on a sword",
					says: "Bruno threw me out of the smithy for making this in the forge. Then he asked for another.",
				},
				"6": {
					name: "Staircase lentils",
					says: "They cook for as long as it takes to climb five floors. I measured it. Not on purpose.",
				},
				"7": {
					name: "Noodles in a knot",
					says: "When I was a sailor I only learned one knot. This is it.",
				},
				"8": {
					name: "Rice with whatever there is",
					says: "Today there is pumpkin. Yesterday too. Whoever grows the pumpkins is fond of me.",
				},
			},
		},
		barber: {
			planned:
				"Ulises looks at his hands: they have stopped shaking. He says he can do something with hands like these. In a few days he will open something in the town.",
			opened: "Ulises has opened a barber's, in the lower left of the town.",
			door: {
				"ready-soon": "A pair of scissors, practicing on the air. It is not open yet.",
				away: "The barber's is closed. Ulises went out, and left a light on.",
			},
			title: "Ulises, the barber",
			note: "He won't take your coins. His hand won't shake either.",
			keep: "I like it",
			leave: "Leave it as it was",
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
		"neighbor-7": {
			barely: "You came back from floor {$floor} by a finger. I know fingers. That one was thin.",
			unhurt: "Not a scratch, on floor {$floor}. I looked for one. I looked twice.",
			together:
				"On floor {$floor} there were several of you, and nobody was one too many. That's hard to cut.",
			quick: "Floor {$floor}, in one snip. That's how cloth is cut, too.",
		},
		"neighbor-8": {
			barely:
				"On floor {$floor} you hung from a very thin thread. Thin threads can be good. But don't lean on them.",
			unhurt: "Floor {$floor}, without a single mark. Let me see you in the light. Yes. Not one.",
			together: "A stone shines more beside another. So did you all, on floor {$floor}.",
			quick:
				"Floor {$floor}, so quickly? I'd still be putting on my glasses. Good work, all the same.",
		},
	},
	/** What some people say after the character fell: advice that holds in the game, or something of their own. */
	falls: {
		"ulises-spikes":
			"The spikes show their points before they come up. I see a point and I stop. I stop a lot, in general.",
		"ingrid-spikes":
			"I mark the spikes on my map. No shield stops them, because they come from below. Roll over them, and don't stop halfway.",
		"tome-arrows":
			"Those walls only shoot while there's something alive in the room. Deal with that first and you can cross it whistling.",
		"mirta-arrows":
			"The arrows in the walls always leave the same hole, and always take the same time. Count between two. Then cross.",
		"flora-trap":
			"It wasn't even a monster, was it? Those things hurt monsters too, you know. Sometimes it's enough to let them walk first.",
		"casilda-trap":
			"Chapter seven: the floor. I've got eleven pages on what the floor can do to a person. You'd be footnote four. An honorable one.",
		"fermin-boss":
			"Against one of those, don't try to win the first time. Pick one of its blows and learn it. Tomorrow, another one.",
		"berta-boss":
			"That big one has filled more beds than winter. And here you are, on your feet. Have some soup before you say you're going back.",
		"ragnar-boss":
			"One of those big ones beat me too. When I tell it, there were six of them. There was one. You're the only person I've told.",
		"casilda-boss":
			"Every big one has something that hurts it more than the rest. The bestiary has a place to write it down. Mine's full of question marks.",
		"tome-boss":
			"I've seen people come back from that one on a stretcher, and a week later come back walking. The stairs were the same ones.",
		"lia-rival":
			"The one that beat you has a name now! I heard it already. It stays near your bag and it's in no hurry, so you don't have to hurry either.",
		"ramona-rival":
			"So it kept something of yours. What it takes, it keeps whole: beat it and you get it back. I wish my cousin were like that.",
		"ulises-rival":
			"I heard it's stronger since it beat you. I'd take my time. I'd take years. You could take a few days.",
		"nilo-bowmen":
			"An arrow flies straight, and a pillar doesn't move. Put one between you and the bow. The air does the rest, which is nothing.",
		"marina-bowmen":
			"When the one with the bow goes still, the arrow is coming. That's when you step aside, like with a wave. Not before.",
		"olwen-wolves":
			"Wolves look for your back. Put it against a wall and they've nothing left to look for. And don't run. They love it when you run.",
		"sunna-wolves": "Wolves. They hate fire. I don't like it much either.",
		"berta-wolves":
			"A wolf sat at my door one whole winter. I was scared until I saw it was cold. Yours weren't cold, were they? No. Eat something.",
		"zoilo-skeletons":
			"For bones, a hammer, or your fists. A point goes right between them. Say sorry first: that part isn't technique, it's manners.",
		"tome-skeletons":
			"Beaten by somebody who was already dead. Don't take it badly. They've been practicing for much longer than you.",
		"einar-callers":
			"Never leave a goblin for last. When it's alone it calls, and others come. I carved it on a milestone, but I spelled goblin wrong.",
		"lope-goblins":
			"I played a goblin once. Third row, no lines. You learn a lot about them: nobody ever looks at the third row, and that's the one that gets you.",
		"dayo-heavy":
			"That kind takes ages to turn. So don't stand where it looks. Go around, hit its back, and be gone when it finds you.",
		"ramona-slimes":
			"It's like my dough: cut it in two, leave it alone for a bit, and you have two whole ones. So don't leave it alone.",
		"amaru-slimes":
			"You hit it and then there were two! That happened to me too! The small ones fall with one blow, but you've got to be quick or they grow!",
		"haru-undead":
			"The ones who got up again were people. I leave a lamp lit for them on the first step. It isn't much. It's a lamp.",
		"saturnina-ghosts":
			"They aren't bad, my love. Nobody told them it was over. I told one, once, and it stayed for tea.",
		"bosco-orcs":
			"An orc once ate three bowls of my soup and left without hitting me. The fourth pot, it took with it. I still think of that as a friendship.",
		"casilda-dragons":
			"Each color of dragon hates a different thing. Look at the color before you choose what to carry. I learned it running, so it's well researched.",
		"tome-dragons":
			"A dragon! In my day, if we saw a big lizard, we went home. And we told everybody it was a dragon.",
		"melina-elementals":
			"It was made of one single thing, wasn't it? A machine with one single part fails in one single way. Find out which, and bring that.",
		"ragnar-first":
			"Floor {$floor}? I fell there too. I tell people I was resting. You can use that one. I'll lend it to you.",
		"ingrid-map":
			"What you walked is still on your map, fall or no fall. So you didn't come back from floor {$floor} with nothing.",
		"fermin-any": "I fell on floor twelve. I don't talk about it. That was me talking about it.",
		"mirta-any":
			"I count the ones who come back, however they come back. Last night I counted you. It was a good number.",
		"bosco-any":
			"I sent you soup while you slept. They told me you couldn't eat asleep. I told them to leave it near your nose.",
		"lia-any":
			"Everybody's got a story about a return stone they used too late. Nobody's got one about using it too early. Think about it!",
		"tadeo-any":
			"One fell fourteen times on the same day. And said sorry to the floor each time. You're doing very well.",
		"saturnina-any":
			"Your bag's still down there, my love. It loses a little each day, not everything at once. Go calm, or don't go. Potatoes don't rush either.",
		"maeve-any":
			"Don't keep the last potion for later. I've met later. It comes with your hands full.",
		"zoilo-any":
			"I saw them bring you in lying down and I went for the shovel. Force of habit. What a pleasure it was to put it away.",
		"lope-any":
			"I've fallen on stage two hundred times. The secret is the same every night: get up before the applause ends. You did.",
		"tome-any":
			"I've watched those stairs for forty years. The ones who go far are the ones I've seen carried up more than once. Write that down.",
		"tome-deep": "Floor {$floor}? In my day nobody fell on floor {$floor}. Nobody got there.",
		"ramona-any":
			"My first hundred loaves were bricks. There's one holding my door open. I look at it when I have a bad day. Do you want it?",
		"ramona-potion":
			"Drinking a potion takes a while, and nobody down there waits for you. Go behind something first. I eat cake the same way.",
		"ulises-any":
			"I didn't sleep until they told me you'd woken up. Then I slept until noon. Thank you for waking up.",
		"ulises-deep":
			"Floor {$floor}. You were on floor {$floor}. I get dizzy on a chair. Being carried back from there sounds very reasonable to me.",
		"berta-any":
			"I saw them carry you past and put the soup on. I worry with a pot. Everybody worries with what they have.",
		"berta-sleep":
			"You got up without a scratch, I can tell. But the armor's the same as last night. Bruno's open. Go before you go down.",
		"flora-any":
			"I left a flower beside you at the church. It was a bit crushed and it stood up again. I didn't choose it by chance.",
		"flora-roots":
			"What you'd written down by praying is still yours. That doesn't fall with you. It's like roots: nobody sees them, and there they are.",
	},
};
