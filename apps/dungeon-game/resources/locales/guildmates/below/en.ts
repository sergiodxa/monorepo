/**
 * What the adventurers of the Guild leave below, say when they are met there and remember later in town, with the
 * notices about them. What goes over a head fits in a bubble on an upright phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	notices: {
		fight: "Somebody is fighting on this floor, and they're not alone in it.",
		hurt: "Somebody is calling, not loudly. They're on this floor.",
		met: "{$name} is in the middle of a fight.",
		walking: "{$name} is coming with you. Get them back to town, whichever way you like.",
		home: "{$name} is home. The Guild paid you {$coins} coins.",
		carried: "The Guild found {$name} and brought them home. They'll be fine.",
		fell: "The Guild brought {$name} back too. They'll be fine.",
	},
	trace: {
		fire: "A fire somebody put out with care. The stones around it are cold.",
		whose: "The stones are set the way {$name} sets them. {$name} slept here, and went on.",
		bundle: "A bundle, neatly tied. Somebody means to come back for it. Better to leave it.",
		note: "A note",
		coldFire: "A cold fire",
		left: "Something left behind",
		leave: "You leave it where it was.",
	},
	hurt: {
		pays: "The Guild pays you {$coins} coins if you both get back to town. {$name} can't fight.",
		busy: "You're already walking somebody. Come back for {$name} after that.",
		stay: "Not now",
		take: "Go together",
	},
	/** What the Guild gave for the walk home. */
	paid: "The Guild pays you {$coins} coins.",
	/** What each one leaves, says and remembers. */
	people: {
		"adventurer-1": {
			note: "Ragnar was here. Three giants, one breath. All right: two bats. But large ones.",
			bundle:
				"A drinking horn wrapped in a red cloth. Ragnar's name is carved on it, much bigger than it needs to be.",
			call: "Ha! At last, an audience!",
			thanks: "We won! In my story you're in it.",
			rescued: "Slowly. As if it were my idea.",
			"foe-near": "That one's yours. I'm generous.",
			hurt: "Ow! Leave that out of the story!",
			ask: "A step broke under me. A cowardly step, from behind. My knee says no to the stairs. Walk me home? I'll tell it so you come out well.",
			home: "Home! I'd have managed it alone. In a week or two. No, listen: thank you. I mean that one.",
			later: {
				note: "You read my note? Then you know about the bats. In town they're giants. Let's keep it that way.",
				fight: "That fight below? I tell it every night. You've grown a head taller already.",
				home: "Knee's mended. I tell everybody I carried you. Ingrid laughed for an hour. She knows.",
			},
		},
		"adventurer-2": {
			note: "Forty-one steps from the stairs to here. The wall on the left lies. Don't trust it. Ingrid.",
			bundle:
				"A roll of maps tied with green string. The corners are folded the way Ingrid folds them.",
			call: "On your left. No, my left.",
			thanks: "Good angle. I'll note it down.",
			rescued: "Twelve rooms. I can do twelve.",
			"foe-near": "One ahead. I won't be drawing it.",
			hurt: "Careful. That's my drawing arm.",
			ask: "I measured the drop badly. My ankle confirms it. I have the way out drawn, but somebody has to walk it with me. Will you?",
			home: "Home, and by the route I had marked. The Guild pays you by the floor. I checked their sums. They're right.",
			later: {
				note: "You read my note about the wall. I went back and measured it again. It still lies.",
				fight: "I drew that room we fought in. You're the small cross in the middle. It held.",
				home: "The ankle draws a straight line again. I've marked where you found me. A small star.",
			},
		},
		"adventurer-3": {
			note: "Water on the right, dry. Fire on the left, warm till noon. Rest here if you need to. Fermín.",
			bundle:
				"Two cups wrapped in an old scarf. One of them has never been used. They are Fermín's.",
			call: "Stay near the wall. I'm all right.",
			thanks: "Good hands. Go home early today.",
			rescued: "Slow is fine. Slow gets there.",
			"foe-near": "Let it come to you. Don't run.",
			hurt: "It's nothing. Keep walking.",
			ask: "The knee gave out. It does, some winters. I could wait here until it passes, but the soup is on at home. Would you walk with me?",
			home: "Home. I've brought a good many people up those stairs. It's strange to be the one brought. Thank you.",
			later: {
				note: "So you found where I rested. Did you rest? No. Nobody does. I'll write it bigger.",
				fight: "You stayed, down there. Most run past. I'd have understood it. But you stayed.",
				home: "The knee's fine. I set a third bowl on the table last night. Come one day. The soup is bad.",
			},
		},
		"adventurer-4": {
			note: "Lesson for whoever comes next: count the doors before you count the foes. Signed, Mirta.",
			bundle:
				"A piece of chalk and a small slate, with six names on it and six ticks. It is Mirta's writing.",
			call: "Watch my feet! That's the lesson!",
			thanks: "Full marks. And thank you.",
			rescued: "Rule one: we both come home.",
			"foe-near": "Who sees it? Hand up. Good.",
			hurt: "Even teachers fall down. Go on.",
			ask: "I told my class never to come down alone, and I came down alone. My ankle is giving me the lesson. Would you take me home? I'd count it as homework.",
			home: "Two went up, two came back. That's the sum I like. The ticks are yours today.",
			later: {
				note: "You read my lesson? Then tell me. What do we count first? Doors. Very good.",
				fight:
					"I told the class how you fought beside me. They asked if you do homework. I said of course.",
				home: "The ankle's well. The class wrote you a card. It has three spelling mistakes. I left them in.",
			},
		},
		"adventurer-5": {
			note: "There's bread under the flat stone. If it's green, it isn't bread any more. Eat well. Bosco.",
			bundle:
				"A pan wrapped in a cloth that still smells of garlic. There is only one cook who comes down here: Bosco.",
			call: "Mind the pan! And the big one!",
			thanks: "Come and eat. That's an order.",
			rescued: "Lean on me. No, wait. Other way.",
			"foe-near": "Not at the table! Get it away!",
			hurt: "Ow. I've had worse from an oven.",
			ask: "I slipped on my own soup. Don't tell anybody. My foot's the size of a loaf. Could you take me up? There's a pot waiting, and it doesn't stir itself.",
			home: "Home, and the pot didn't burn! Sit down. No? Then take it with you. You've earned a hot meal.",
			later: {
				note: "You found the bread? And was it green? Good. I was worried about that bread.",
				fight: "After that fight I made a stew and named it after you. It's strong. It needs salt.",
				home: "The foot's back to its size. I put a plate aside for you every day. I end up eating it, but I put it aside.",
			},
		},
		"adventurer-6": {
			note: "Bet you ten coins you don't stop to read this. Ha! You owe me ten coins. Lía",
			bundle:
				"A satchel with one letter left in it. On the back it says: if found, run. That is Lía.",
			call: "Bet you I get more than you!",
			thanks: "I owe you one! Tell everybody!",
			rescued: "Fast! Well. As fast as I can.",
			"foe-near": "Left, left! It's on the left!",
			hurt: "Ow! That one doesn't count!",
			ask: "I ran the stairs in a dark room. I won the race. Then I lost to the wall. Can you get me home? I've letters to deliver, and one of them is a love letter.",
			home: "We made it! Record time for three good legs between two. The love letter gets there today, thanks to you.",
			later: {
				note: "So you did stop to read it! You owe me ten coins. Fine, five. Fine, nothing. But I won.",
				fight:
					"I've told everybody about that fight! It arrived before you did. In some streets you had wings.",
				home: "My leg's fine, I raced a cat this morning. I lost. The person in the love letter said yes, by the way.",
			},
		},
		"adventurer-7": {
			note: "One begs your pardon for the state of the room. One was in a hurry. With respect, Tadeo.",
			bundle:
				"A pair of hand wraps, washed and folded in a perfect square. Nobody but Tadeo folds them like that.",
			call: "Good day! One is a bit busy.",
			thanks: "A pleasure. Truly. One is grateful.",
			rescued: "After you. One insists.",
			"foe-near": "Excuse me. There's one behind it.",
			hurt: "Pardon. One got in the way.",
			ask: "Forgive one for not getting up. One gave a very good punch to what turned out to be a wall. The wrist is one thing, the foot another. Might one ask for your arm as far as town?",
			home: "One is home, and it's your doing. One would shake your hand, but one has only the left. There. An honor.",
			later: {
				note: "You read one's note. One hopes the writing was clear. One had gloves on.",
				fight: "One thinks of that fight often. Beautiful manners. Yours, one means, not theirs.",
				home: "The hand is well, thank you. One greeted a wall this morning, from a distance. We've made up.",
			},
		},
		"adventurer-8": {
			note: "Cold. Good. Go on. S.",
			bundle: "A stone wrapped in white wool, still cold to the touch. It is Sunna's.",
			call: "Four. I have two.",
			thanks: "You're quick. Thanks.",
			rescued: "I walk. You look.",
			"foe-near": "There. Low.",
			hurt: "Cold helps. Go.",
			ask: "Ice broke. My ice. Leg hurts. Home is far. Come with me?",
			home: "Home. You didn't talk on the way. That was good. Thank you.",
			later: {
				note: "You read it. It was short. It's still true.",
				fight: "That fight. You were warm. I don't say that much.",
				home: "Leg's good. I left ice at your door. It melted. It was a gift.",
			},
		},
		"adventurer-9": {
			note: "I WAS HERE! ME! AMARU! I came all this way! If you see Fermín say it was less!",
			bundle:
				"A lamp with a tiny drawing of two people under one sun. Amaru draws that on everything.",
			call: "Look! Look! I'm doing it!",
			thanks: "Did you see? We did it! Both of us!",
			rescued: "I can walk! Look! Ow. I can walk!",
			"foe-near": "There! There's one! I saw it first!",
			hurt: "Ow! It didn't hurt! It did a bit!",
			ask: "You came! I fell off a rock. I'd climbed it to see further. I did see further! My foot got stuck, though. Will you take me home? Please don't tell Fermín it was a rock!",
			home: "We're home! I told Fermín about the rock. I couldn't help it! He made soup. It's awful! Do you want some?",
			later: {
				note: "You saw my note! You really saw it! Did you tell Fermín it was less? Which floor did you say?",
				fight:
					"I told Fermín all about our fight! Twice! He said nothing for a bit, and then he said: good.",
				home: "My foot's all better! I'm not climbing rocks. Small ones. I'm climbing small ones.",
			},
		},
		"adventurer-10": {
			note: "The third carving is a forgery. (1) Do not cite it. Casilda. (1) I made it, for practice.",
			bundle:
				"A book with eleven bookmarks. On the first page it says: property of Casilda, return before Thursday.",
			call: "Behind you! See page forty!",
			thanks: "Remarkable. I'll cite you by name.",
			rescued: "I read that walking heals. We'll see.",
			"foe-near": "A live source. Keep it off me!",
			hurt: "That will need a footnote.",
			ask: "I was reading and walking. The sources agree that one should do only one. I've twisted my ankle, I believe. (1) Would you see me home? (1) I looked it up.",
			home: "Home, with all eleven bookmarks. I'll write it down: the author owes her return to a kind reader.",
			later: {
				note: "You read my note, footnote included! Nobody reads the footnotes. I'm moved.",
				fight: "I've written up our fight. You're on nearly every page. There's an index.",
				home: "The ankle has healed, as predicted on page twelve. You're in the acknowledgments. In first place.",
			},
		},
		"adventurer-11": {
			note: "The draft comes from the left. Follow it and you'll be out before supper. Nilo",
			bundle:
				"A kite folded into a coat pocket's worth of paper. The string has knots only Nilo ties.",
			call: "Wind's with me! Come on in!",
			thanks: "That blew over nicely. Thank you.",
			rescued: "Lighter already. Let's drift.",
			"foe-near": "Something's stirring the air there.",
			hurt: "A gust. Only a gust.",
			ask: "I jumped, and the wind had other plans. It does that. I landed on my hip and the kite landed on me. Would you blow me along as far as home?",
			home: "Fresh air! I could smell it from three floors down. You carry people well. Better than the wind.",
			later: {
				note: "You followed the draft? It's a good one, that. I've left it running.",
				fight:
					"I flew the kite the day after our fight. It went higher than ever. I think it was listening.",
				home: "The hip's all right, it only creaks when it's going to rain. Take an umbrella today.",
			},
		},
		"adventurer-12": {
			note: "Planted a potato by the wall, my dear. If it has come up, don't step on it. Saturnina",
			bundle:
				"A little sack of seed potatoes, each one with a face scratched on it. Saturnina's, no question.",
			call: "Mind the roots, my dear!",
			thanks: "Bless you, my dear. Good soil, you.",
			rescued: "Give me that arm, my dear.",
			"foe-near": "There's a weed coming, my dear.",
			hurt: "Oh, my old bones. Carry on, dear.",
			ask: "My dear, how good to see a face. I sat down to pull a root, and it turned out the root was pulling me. My back won't have the stairs. Will you walk an old gardener home?",
			home: "Home, my dear, and with my boots on. I've a potato for you. No, take two. You're thin.",
			later: {
				note: "You saw my potato, my dear? Has it come up? Ah, well. They take their time. So do I.",
				fight: "I told the potatoes about that fight, my dear. They grew. They like a good story.",
				home: "The back's straight as a carrot, my dear. Straighter than my carrots, in fact.",
			},
		},
		"adventurer-13": {
			note: "Good morning! If it's night, good morning anyway! I left the lamp full. Haru",
			bundle:
				"A box of wicks tied with a yellow ribbon. The note on it says: for whoever needs light. It's from Haru.",
			call: "Good morning! Sorry! Busy!",
			thanks: "Wonderful! What a bright day!",
			rescued: "Lamp in front. We're off! Good day!",
			"foe-near": "It's dark there, and it moves.",
			hurt: "It's fine! I've seen stars!",
			ask: "Good morning! I went to light a lamp on a high ledge. I lit it! Then I came down faster than I'd gone up. My arm's sore and so is my leg. Shall we go up together? You carry the lamp!",
			home: "Good morning, town! Look at all those lights. One of them's yours now. I'll light it every evening.",
			later: {
				note: "Did you see the lamp I left full? Was it still burning? Good morning, by the way!",
				fight: "Our fight was the brightest part of my week! And I spend my week with lamps!",
				home: "All better! I went up the ladder today. With somebody holding it. You taught me that.",
			},
		},
		"adventurer-14": {
			note: "Don't drink from the blue puddle. I did. It was interesting. Maeve",
			bundle:
				"A row of tiny bottles with no labels, and one black feather. Maeve would say that is label enough.",
			call: "The raven said you'd come.",
			thanks: "He likes you. He likes nobody.",
			rescued: "Mind the bottle. It's awake.",
			"foe-near": "The raven sees one. So do I.",
			hurt: "Ah. That one I'd brewed myself.",
			ask: "I tried a new mixture. My legs fell asleep, and they're still asleep. The raven went for help and came back with a button. So: will you help me home?",
			home: "Home. My left foot has woken up, and it's in a bad mood. The raven has something for you. It's the button.",
			later: {
				note: "You read about the puddle. And did you drink? No? Pity. I wanted a second opinion.",
				fight:
					"The raven keeps doing an imitation of you in that fight. It's very good. It's mostly shouting.",
				home: "My legs are awake. I've labelled that bottle now. It says: no. You may keep the button.",
			},
		},
		"adventurer-15": {
			note: "Measured this corner. Good corner. No hurry. Zoilo. Pascual says hello.",
			bundle:
				"A short spade with a bone tied to the handle. The bone is for Pascual. The spade is Zoilo's.",
			call: "Pascual, sit. Good. Now, not sit.",
			thanks: "Pascual wags. I would too.",
			rescued: "Not today, it seems. Good.",
			"foe-near": "Pascual heard something. Me too.",
			hurt: "I've seen how this ends. Not yet.",
			ask: "I fell in a hole. Yes. I know. It wasn't even one of mine. My ankle's bad, and Pascual can't carry me, he's mostly ribs. Will you?",
			home: "Home. I'd got as far as choosing the place. It can wait. Pascual has buried something for you. It's a compliment.",
			later: {
				note: "You read my note. It's still a good corner. No hurry, as I said.",
				fight:
					"I've crossed your name off the list since that fight. There's no list. Pascual wanted me to say it.",
				home: "I walk well now. I filled in that hole. It took me an afternoon. Nice work, if I say so myself.",
			},
		},
		"adventurer-16": {
			note: "Third hinge from the stairs is mine. Forty years, and it doesn't squeak. Dayo",
			bundle:
				"A small hammer with a worn handle, and a bag of nails sorted by size. That is how Dayo carries them.",
			call: "It's hot in here! Grab an end!",
			thanks: "That's well forged, that was.",
			rescued: "A bent leg. We'll straighten it.",
			"foe-near": "That one's got a crack. There.",
			hurt: "A dent. It's only a dent.",
			ask: "I was fixing a door. The door won. It came down on my foot with all its iron. Good iron, too. Help me up the road? I've walked worse, but not on one leg.",
			home: "Home. Now that's a road well made. You're good metal. Bring me whatever creaks, I'll see to it.",
			later: {
				note: "You saw my hinge? And did it squeak? Of course it didn't. Thank you for telling me.",
				fight: "I think of that fight when I hammer. Good rhythm. I've finished two gates to it.",
				home: "The foot's straight. I went back and hung that door again. It'll outlive us both.",
			},
		},
		"adventurer-17": {
			note: "Eleven went in, ten came out. If you see a sheep, she's Monday. Olwen",
			bundle:
				"A shepherd's bell stuffed with wool so it won't ring. Olwen does that when she works.",
			call: "One, two, three... Help me count!",
			thanks: "All here. I counted you twice.",
			rescued: "Stay close. The flock's just us.",
			"foe-near": "A stray one. It's no sheep.",
			hurt: "Easy, easy. That's for me, not it.",
			ask: "I came down after Monday. She's at home. She was at home all along. I found that out from a hole in the floor. My leg's bad. Will you herd me back?",
			home: "One, two. All home. Monday came to the gate to look at you. That's a great deal, from Monday.",
			later: {
				note: "You read my note about Monday? She was behind the shed. She's always behind the shed.",
				fight: "I count you with mine at night, since that fight. I fall asleep right after you.",
				home: "The leg's well. Monday's been following me everywhere. I think she's counting me.",
			},
		},
		"adventurer-18": {
			note: "Cairful. The flor hear is lower then it lookes. I cheked. Einar",
			bundle:
				'A flat stone with a word carved in it. It should say "luck". It says "duck". It\'s Einar\'s.',
			call: "Mind the rune! It's not dry!",
			thanks: "Grate work! I'll carve that.",
			rescued: "Slow. My leg's got a typo.",
			"foe-near": "There's one! With an R! Or two!",
			hurt: "Ow. That's spelt with an O.",
			ask: "I carved a rune for jumping far. It said something else. I'm not sure what. I did go far. My ankle didn't like it. Will you take me home? I'll carve you a thank you. A short one.",
			home: 'Home! I carved you this. It says "frend". I checked it three times.',
			later: {
				note: "You read my note! And you understood it! That makes two of us.",
				fight:
					"I've carved our fight on a stone. There wasn't room for the end. You'll remember it, though.",
				home: "The leg's good. I rubbed that rune out. Now it says \"soup\". I don't know how.",
			},
		},
		"adventurer-19": {
			note: "Exit, pursued by a slime. The author will return in act two. Lope",
			bundle:
				"A mask with one side laughing and the other one tired. On the inside it says: Lope, dressing room one.",
			call: "Ah! The hero enters! On cue!",
			thanks: "Applause! For you, this once.",
			rescued: "Exit the wounded, leaning. Slowly.",
			"foe-near": "From the wings! The villain!",
			hurt: "Ah! No, that one was real.",
			ask: "I was rehearsing my great fall. I have never done it better. The ankle, alas, believed me. Would you play the friend who brings me home? It's the best part. It has no lines.",
			home: "And they come home! Curtain! You never missed a step. I missed several. Take a bow, it's yours.",
			later: {
				note: "You read my exit? They usually only see me come in. What did you think of the slime?",
				fight: "I've put our fight on stage. I play you. I've taken off a few years. From me.",
				home: "The ankle's back on tour! In the play I walk home on my own. Forgive me. It's the theater.",
			},
		},
		"adventurer-20": {
			note: "Tick. All in order up to here. Tock. After here, I don't know. Melina",
			bundle:
				"A tin box full of small gears, each one wrapped in paper. A spring in it still sings. It's Melina's.",
			call: "Tick, tock! They're out of step!",
			thanks: "In time! Both of us in time!",
			rescued: "Click. It holds. Let's walk.",
			"foe-near": "Something's grinding. That one.",
			hurt: "A loose screw. It's fine. Tock.",
			ask: "My bird's wing got stuck and I reached up for it. The ledge wasn't screwed on. Now my knee goes tick and doesn't go tock. Will you walk me home? The bird will sing if you wind it.",
			home: "Home, and on the hour. Listen to the bird: it's learned your footsteps. It does them very well.",
			later: {
				note: "You read my note? Everything was in order after there too? Good. I'll oil that sentence.",
				fight:
					"I've timed our fight over and over. You were never late. Not once. Do you have a spring?",
				home: "The knee goes tick and tock. The bird still does your footsteps at night. I've grown used to it.",
			},
		},
		"adventurer-21": {
			note: "Low tide at noon. Watch the stones, they're slippery as eels. Marina",
			bundle:
				"A net mended with blue thread, and a dried fish in the middle. Marina calls that a lunchbox.",
			call: "All hands on deck! That's you!",
			thanks: "Fair winds to you, sailor. Thanks.",
			rescued: "Cast off. Slowly. I'm taking water.",
			"foe-near": "Fins ahead! Or teeth!",
			hurt: "A leak! A small one! Row on!",
			ask: "Run aground, that's what I am. I slipped on wet stone, me, who was born on a wet deck. My leg won't steer. Will you tow me into port?",
			home: "Land! You tow well. I've got a fish for you. It's a good fish. It was a better one this morning.",
			later: {
				note: "You read my note about the tide? There's no sea down there, I know. There's still a tide.",
				fight: "That fight, eh? I've been in storms with a worse crew. Come and fish one day.",
				home: "The leg steers again! I named the boat's bucket after you. It's the most useful thing on board.",
			},
		},
	},
};
