/**
 * What each person of the town asks for in English, in the order of the rules: the words that ask, what is
 * said by whoever is met below because of it, and the thanks, with what they answer to a yes and a no.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	"neighbor-1": {
		accepted: "That's the spirit. In my day there were people like you too. Two or three.",
		declined: "Never mind. I've waited forty years. One more afternoon won't show.",
		waiting: "All quiet. I'm here by the well, as always. So is the well.",
		first: {
			ask: "Forty years ago {$name} chased me up a whole staircase. I got to the top first, but I never went down it whistling again. Would you see to it?",
			thanks: "Really? I'm going to climb my stairs at home twice, just to celebrate.",
		},
		second: {
			ask: "I leaned my cane on a wall down there to tie my boot. That was eleven years ago. It must still be leaning.",
			thanks: "My cane! It stands straighter than I do. It always was a bit proud.",
		},
		third: {
			ask: "I owe Elvira a letter. She lives down there. I started it when the stairs were new. It's finished now, I think.",
			met: "From Tomé? Let's see. “Dear Elvira: it's cold today.” And that's all. Forty years for that. I'm keeping it.",
			thanks: "She laughed? Then it was worth the rush.",
		},
	},
	"neighbor-2": {
		accepted: "Good! I'll save you a loaf. If you're late, I'll save you the memory of a loaf.",
		declined: "That's fine. Dough knows how to wait too. Better than I do, even.",
		waiting: "Take your time. What comes out early stays raw inside.",
		first: {
			ask: "I need bones for a broth. Don't ask me whose they were. The broth doesn't care either.",
			thanks:
				"What good bones. They have character. The whole street will smell wonderful tomorrow.",
		},
		second: {
			ask: "Elvira lives down there and has eaten hardtack for a year. Take her this bread before she turns into one.",
			met: "Ramona's bread? Still soft? Don't look. I'm going to eat it all, and I'm a little embarrassed.",
			thanks: "She ate it standing up? That's how you eat bread when it's good.",
		},
		third: {
			ask: "{$name} cost me half my customers. It didn't eat them: it scared them. For selling bread it's the same. Give me a hand?",
			thanks: "I sold out before noon today. {$name} keeping quiet is so good for business.",
		},
	},
	"neighbor-3": {
		accepted: "Yes! It's a mission! A real mission! Can I tell everybody?",
		declined: "Aw. Okay. I'll ask the cat, but the cat always says no.",
		waiting: "Now? Is it done now? And now? And now?",
		first: {
			ask: "My wooden knight fell through the grate! His name is Sir Brave. He's scared of the dark, so hurry.",
			thanks: "Sir Brave! He says he didn't cry. I believe him, but only a bit.",
		},
		second: {
			ask: "I'm going to fly off the bench. I have the bench. I just need the wings. Don't tell my mom!",
			thanks:
				"Wings! They smell awful! They're perfect! Now I have to tie them on. Do you know knots?",
		},
		third: {
			ask: "{$name} lives under my bed. My mom says no, it lives in the dungeon. That's worse! Will you beat it for me? You can borrow the lid.",
			thanks: "I looked under the bed and there was nothing! Well, one shoe. You beat it!",
		},
	},
	"neighbor-4": {
		accepted: "Really? Down there? Today? I had to sit down just hearing you say it.",
		declined: "That's the most sensible answer I've heard all year.",
		waiting: "Don't tell me anything yet. Tell me when it's over, and in daylight.",
		first: {
			ask: "At night, by the pond, you can hear a name: {$name}. I don't know who says it. I don't want to know. I want it to stop.",
			thanks: "Nothing last night. I still didn't sleep, because of the silence. But thank you.",
		},
		second: {
			ask: "I went down three steps with my good lamp, a shadow moved and I let go. The shadow was mine. The lamp kept going down.",
			thanks: "My lamp! That makes three for the cellar. One day I might even go.",
		},
		third: {
			ask: "Teo bet me he'd go down and be back before dinner. That was yesterday's dinner. Not that I'm worried. Well, yes. That's it.",
			met: "Did they eat already? What was it? Tell Ulises I won: we never said which dinner. By the way, which way is out?",
			thanks: "He's back? And he wants me to pay him? What a relief! I'm not paying him.",
		},
	},
	"neighbor-5": {
		accepted:
			"Thank you, dear. But first you sleep, then you eat, and then you go down. In that order.",
		declined: "It's good to say no. Better than saying yes with that sleepy face.",
		waiting: "There's no hurry. Have you slept? That, I'm in a hurry about.",
		first: {
			ask: "Rufo sells from floor to floor in torn boots. Torn! These are dry and mended. Watch him put them on.",
			met: "Berta asked you to watch me put them on? Fine. Watch. Left. Right. Tell her I washed my feet, too.",
			thanks: "He put them on? Both? Then I'll sleep tonight as well.",
		},
		second: {
			ask: "Teo rents my back room. He didn't sleep in his bed last night, and I made that bed. Somebody should go and look.",
			met: "Berta wants me? With which face? The soup one or the dirty dishes one? ...I'm going right now.",
			thanks: "He's asleep already. With his boots on, but asleep. One thing at a time.",
		},
		third: {
			ask: "I lent a pot to somebody who was going down. The person came back and the pot didn't. That's a very odd order.",
			thanks: "My pot! A bit dented. Like everything that comes back from there.",
		},
	},
	"neighbor-6": {
		accepted: "Thank you. I'll leave a flower for your luck. A fresh one.",
		declined: "Of course. Some things bloom another day.",
		waiting: "Good things take time. But don't forget, because they wilt.",
		first: {
			ask: "They say a flower nobody planted grows down there. Bring it with some of its soil, please. Flowers get homesick too.",
			thanks: "Look how pale it is. I'll introduce it to the sun slowly, so it isn't frightened.",
		},
		second: {
			ask: "Elvira hasn't seen a garden in years. Take her this one. I left the root long, so she can plant it where she likes.",
			met: "It smells wet. Like rain. I'd forgotten that rain has a smell. Thank you, and thank Flora twice.",
			thanks: "She put it by the lamp? Then it will do well. So will Elvira.",
		},
		third: {
			ask: "The frost is coming and my pots are cold. I'd wrap them in hides. They needn't be pretty. Flowerpots don't look.",
			thanks: "They look like little bears. Now the cold can come.",
		},
	},
	"neighbor-7": {
		accepted: "Good. I'll note the day you left. I note everything.",
		declined: "No is an answer too. A short one. I like short ones.",
		waiting: "I'm not in a hurry. I'm counting. It isn't the same.",
		first: {
			ask: "I'm missing a button. One. I've counted them forty times. It fell down there, and it's looking at me from there.",
			thanks: "That's the one. Two holes, a bit proud. Now they all add up.",
		},
		second: {
			ask: "I'm cutting myself a coat, the last one I'll make. I need hides that have seen worse winters than me.",
			thanks: "Thick, stubborn, no good side. We're going to understand each other.",
		},
		third: {
			ask: "Rufo sells with bare hands. I measured them from here, by eye. These gloves fit. Tell Rufo not to argue.",
			met: "They fit! How did Celina... By eye? From up there? Now I'm scared, but warm.",
			thanks: "Of course they fit. I'm glad all the same. Don't spread it around.",
		},
	},
	"neighbor-8": {
		accepted: "Thank you. Slowly, please. Things done slowly come out whole.",
		declined: "That's fine. A good no is worth more than a hurried yes.",
		waiting: "I'm waiting. I'm good at it. I once waited a year for a pearl.",
		first: {
			ask: "{$name} once took my magnifying glass. I don't want it back, it must be full of teeth. I want {$name} to stop looking so closely.",
			thanks: "Gone? I'm going to look at the sky for a while. That one needs no glass.",
		},
		second: {
			ask: "I dropped a little stone down there. It's worth nothing. I carried it in my pocket for fifty years, and now the pocket is cold.",
			thanks: "Look at it. Ugly, isn't it? Now breathe. Fifty years, and it still surprises me.",
		},
		third: {
			ask: "I'm making one last lamp, a tiny one. For the glass I need wings, the kind light goes through. Nobody makes a glass that thin.",
			thanks: "Hold it up to the light. See? They flew all their lives for this.",
		},
	},
	"adventurer-1": {
		accepted: "Perfect! I'd go myself, but somebody has to stay and tell the story.",
		declined: "Wise choice. I once said no too. Just once. Out of nine.",
		waiting: "No hurry. I've already started telling how it ends, so do it more or less like that.",
		first: {
			ask: "I've beaten {$name} nine times already. The thing is, nobody told {$name}. Would you do me the favor?",
			thanks: "Down? Ten times, then! The tenth is yours, but I'm adding it to mine.",
		},
		second: {
			ask: "I lost my boots down there. Fighting. Well, running. Towards the fight. If they point at the exit, don't jump to conclusions.",
			thanks:
				"My boots! Did you see which way they pointed? You did? Ah. Lovely afternoon, isn't it?",
		},
		third: {
			ask: "I told people {$name} is afraid of me. Now they want proof. So: you handle the proof and I handle the story.",
			thanks: "I've told it already. In my version we went together. It seemed only fair.",
		},
	},
	"adventurer-2": {
		accepted: "Noted. Keep your feet where your eyes are. It's the best shortcut I know.",
		declined: "Understood. I'll rub it out. That's exactly why I draw in pencil.",
		waiting: "Still on the same floor. Floors don't move. I checked.",
		first: {
			ask: "A map of mine blew away. Underground, yes. I wanted to find where the wind came from, but for that I need the map.",
			thanks: "It's all here. Even the coffee stain, which marks north.",
		},
		second: {
			ask: "I hired Teo to measure corridors. He measures very well. Coming back, less so. He'll be in a corner, and he'll have measured it.",
			met: "This room is nineteen steps long. Or twenty-one, if you're sad. Tell Ingrid I found the exit. Now that you're here.",
			thanks: "He brought the measurements. There's a column that says “sad”. I'm not deleting it.",
		},
		third: {
			ask: "Rufo sells my maps below. The last one has a mistake: a staircase that doesn't exist. Take him this before somebody climbs it.",
			met: "A staircase that doesn't exist? Ah. So that's why that gentleman came back so angry. Give it here, I'll swap them.",
			thanks: "One mistake less in the world. Three left. I know where they are.",
		},
	},
	"adventurer-3": {
		accepted:
			"Thank you. Go down slowly and come back by day. If it can't be by day, come back anyway.",
		declined: "That's all right. Saying no in time is also guarding a door.",
		waiting: "No hurry. I learned it late, but I learned it: nobody runs for pleasure down there.",
		first: {
			ask: "{$name} is near the way Amaru takes. I can go, but I'm slow, and Amaru isn't. Would you?",
			thanks: "Thank you. Don't tell Amaru I asked. Amaru knows already, but don't.",
		},
		second: {
			ask: "Amaru grew and the cape didn't. With some hides I can let it out. I sew better than I cook. That isn't saying much.",
			thanks: "These are good hides. It will be crooked, but warm. That's enough.",
		},
		third: {
			ask: "Elvira once held my lamp when I couldn't. This one is for her. You don't have to explain it.",
			met: "Fermín owed me nothing. Tell him I'll keep it lit, on the side of the stairs. He'll understand.",
			thanks: "On the side of the stairs. Yes. Of course she would.",
		},
	},
	"adventurer-4": {
		accepted: "Very good. First look where the way out is. Then, everything else.",
		declined: "Correct answer. Knowing when not to go is half the course.",
		waiting: "You still have time. Don't run. Well, run if you must. We covered it in class.",
		first: {
			ask: "I'm missing a student: Teo. I sent the class to count floors and five of six came back. I count to six very well.",
			met: "Present! That's what you say, isn't it? I was counting the floors. I'm at three. Which one is this?",
			thanks:
				"Six of six. I gave him a nine. The missing point is for not checking where the door was.",
		},
		second: {
			ask: "The notebook with the class list is still below. All the names are in it, also those who no longer answer. I don't want to lose it.",
			thanks: "They're all here. Thank you. Tomorrow I'll read them again, out loud.",
		},
		third: {
			ask: "Tomorrow I teach a class about {$name}. It's theory, and I'd like it to stay theory. Would you take the practical part?",
			thanks:
				"Excellent. They'll ask me whether you ran. I'll say yes, and at just the right moment.",
		},
	},
	"adventurer-5": {
		accepted:
			"That's it! But you're not leaving on an empty stomach. Open wide. There, now you can go.",
		declined: "No problem. Have you eaten? Then you've done today's important thing.",
		waiting: "Everything is on a low flame. You too. Come back when it's done.",
		first: {
			ask: "I left a pot on the fire down there. A week ago. I don't mind about the soup any more. The pot, I do.",
			thanks: "My pot! I won't tell you what was in it. I've given it a name.",
		},
		second: {
			ask: "I want to make my grandma's bone soup. She bought them at the fair. I have you, which is better than the fair.",
			thanks:
				"What bones! This simmers until tomorrow. I'll keep you a bowl. And another, just in case.",
		},
		third: {
			ask: "This pot is for Elvira. Don't tilt it, don't shake it and don't open it. If you open it, leave her some.",
			met: "Bosco had you carry all this with the pot level? And it's warm. How does he do it? Try it. One spoonful. Two.",
			thanks: "She had seconds? She had seconds! Tonight I'm singing over the dishes.",
		},
	},
	"adventurer-6": {
		accepted: "Ha! I bet you'd say yes. Now I've bet you'll come back. Don't let me down.",
		declined: "And I'd bet on a yes. Oh well. I hadn't bet much.",
		waiting: "How's it going? I ask because of the bets. No, because of you. Because of both.",
		first: {
			ask: "An urgent letter for Rufo. It's been urgent for a month. I'm running the other way today, so I'm betting on you.",
			met: "Urgent? Let's see. “Rufo: don't go to the fair on Tuesday.” Ah. I went. That explains the goat.",
			thanks: "Did he tell you about the goat? I was there! I lost a fortune on that goat.",
		},
		second: {
			ask: "I dropped a parcel while running. I never lose anything. Never. So this didn't happen, and you're not looking for it.",
			thanks: "What parcel? I didn't lose anything. Thanks for not bringing it.",
		},
		third: {
			ask: "I tried Teo out as a courier. I gave him a letter and off he ran. So fast. In no direction. I bet he's still going.",
			met: "The letter? I delivered it. I don't know who to, but they were happy. Am I fired? And which way is up?",
			thanks: "He even delivered it? I owe myself money. Still, he's not getting another.",
		},
	},
	"adventurer-7": {
		accepted: "One is very grateful. Too much, perhaps. Pardon.",
		declined: "Please, not at all. One shouldn't have asked. Pardon.",
		waiting: "One doesn't mean to hurry you. One was just passing by. Several times.",
		first: {
			ask: "One challenged {$name} with the utmost courtesy. There was no answer, only an attack. Would you mind insisting on one's behalf?",
			thanks:
				"One hopes it was a proper fight. No? Well. One is grateful for the result all the same.",
		},
		second: {
			ask: "One took off one's gloves to shake hands. It was a skeleton's hand. The gloves stayed there, from the shock.",
			thanks:
				"The gloves! One missed them. Pardon if one doesn't shake your hand: one is putting them on.",
		},
		third: {
			ask: "The punching bag burst. One apologized to it. Some hides would mend it, if it isn't too much trouble.",
			thanks: "They're perfect. One will punch it with all due respect.",
		},
	},
	"adventurer-8": {
		accepted: "Good.",
		declined: "Also good.",
		waiting: "Too warm for waiting. I wait anyway.",
		first: {
			ask: "{$name}. Fights well. I'm going elsewhere. I don't like leaving things half done.",
			thanks: "Good. I'd have been faster. Not much faster.",
		},
		second: {
			ask: "I left a stone with three lines on it. It marks a path nobody looks for now. I want it here.",
			thanks: "This is it. Still cold. Thank you.",
		},
		third: {
			ask: "Three people came up with the same wound. {$name}. You have good hands. Go.",
			thanks: "Nobody else will come up with that wound. Here. I've talked so much.",
		},
	},
	"adventurer-9": {
		accepted: "Yes! I knew it! Well, I didn't! But I really, really wanted it!",
		declined: "That's fine! I'll ask someone else! Or you, in a while!",
		waiting: "I'm being very patient! Fermín says it hardly shows!",
		first: {
			ask: "I found {$name}! And I hid! It was a great hiding place! Fermín says not yet. Will you go and tell me about it?",
			thanks: "Tell me everything! Did it make a noise? Did you? I'd have made a tremendous noise!",
		},
		second: {
			ask: "I lost the Guild's lamp! Fermín thinks it's in my bag. Technically, there's room for a lamp in my bag!",
			thanks: "Thank you, thank you, thank you! Now it's in my bag. I never lied!",
		},
		third: {
			ask: "Casilda says wings attract lightning! She said maybe. I heard yes! Will you bring me some? It's a tiny experiment.",
			thanks: "Wings! If you hear thunder, it's me. If you hear it twice, get Fermín!",
		},
	},
	"adventurer-10": {
		accepted: "I'll put your name in the acknowledgments. They're four pages. In order of fear.",
		declined: "Noted. “No, thanks.” It's the clearest testimony I have so far.",
		waiting: "Don't hurry on account of the book. The book hurries for nobody.",
		first: {
			ask: "I lost chapter three. I was reading while I walked, and the floor ended before the paragraph did.",
			thanks:
				"Chapter three! Somebody wrote in the margins. With claws. They make some good points.",
		},
		second: {
			ask: "Footnote: wings glow near the crystals. Or I stared too long. I need more wings, or sleep. Wings.",
			thanks: "These do glow, surely. Or it's lack of sleep. I'll say so in a footnote.",
		},
		third: {
			ask: "I'm writing about {$name}. The last paragraph has to say how it ends, and I'm terrible at endings.",
			thanks: "“And then it lost.” No, too dry. May I name you? I've already named you.",
		},
	},
	"adventurer-11": {
		accepted: "How lovely! The wind picked up just when you said yes. Did you feel it?",
		declined: "That's all right. Not everything takes off the first time. Ask my kite.",
		waiting: "I wait looking up. It's what I do best.",
		first: {
			ask: "I let go of my kite down there, for a second. A second is a lot. It must be caught on something, staring at the ceiling.",
			thanks:
				"It's in one piece! A little serious, that's all. It had nobody to laugh with down there.",
		},
		second: {
			ask: "I want a kite that can stand the drips. Made of hide. It'll be heavy and ugly, and I'll love it anyway.",
			thanks: "This is enough. If you see a hide fly by one day, say hello.",
		},
		third: {
			ask: "Rufo says he sells everything but kites. I felt sorry. Take him this one. He can hang it up, even if he never sells it.",
			met: "A kite? Here? Nobody will buy it. ...See how it moves on its own? I'll leave it up. It's not for sale.",
			thanks: "He won't sell it? Then he likes it. How wonderful!",
		},
	},
	"adventurer-12": {
		accepted:
			"Thank you, my dear. Take a sip of water, and the first one, you know, is for the earth.",
		declined: "Don't you worry, my dear. What doesn't grow today grows tomorrow.",
		waiting: "I have the patience of a potato, my dear. Go at your own pace, I'm right here.",
		first: {
			ask: "These potatoes are for Elvira, my dear. Tell her the first is for the earth, and no cheating with the smallest one.",
			met: "Saturnina's potatoes? And no cheating? ...She always knows which one I'll pick. All right. The big one.",
			thanks: "She buried the big one? Very good, my dear. The earth can tell.",
		},
		second: {
			ask: "{$name} trampled my furrow down there three nights running. I'm patient, my dear, and so are potatoes. But it gets tiring.",
			thanks:
				"The furrow is quiet now. When I harvest, the second potato is yours. You know who gets the first.",
		},
		third: {
			ask: "I left my shovel standing by a potato, to remember the potato. The potato I remember. It's the shovel that's missing.",
			thanks: "The shovel! And the potato? Still there? So obedient.",
		},
	},
	"adventurer-13": {
		accepted: "Thank you! I'll leave a lamp lit at the door for when you're back.",
		declined: "No trouble at all. Good day anyway! A no can be said with light too.",
		waiting: "The lamp at the door is still lit. I give it oil every night.",
		first: {
			ask: "I left a lamp lit and I can't see it from the stairs any more. It must have run out of oil. Or felt lonely.",
			thanks: "Hello! Sorry, I was talking to the lamp. And hello to you! Good day!",
		},
		second: {
			ask: "Rufo works in the dark to save oil. Last week he sold a cheese instead of a shield. Take him this, please.",
			met: "So much light! Let's see... This is a cheese? Then what did I sell the man with the helmet? Thank you. I think.",
			thanks:
				"Can he see what he sells now? Poor man. But it's better like that. It nearly always is.",
		},
		third: {
			ask: "{$name} puts out my lamps. One by one, very carefully. I feel a bit sorry, but I have no others.",
			thanks:
				"They all stayed lit last night. I put one more there, where it used to be. For whoever passes.",
		},
	},
	"adventurer-14": {
		accepted: "Good. The raven will watch how you do. Don't feed it. It has eaten.",
		declined: "Good. I prefer a no in time. So does the raven.",
		waiting: "I haven't forgotten. The raven even less. But there's time.",
		first: {
			ask: "Fangs, with the tip whole. What I make from them heals a lot of people. More than I like.",
			thanks: "Good tips. That makes twelve remedies and only one revenge.",
		},
		second: {
			ask: "The raven dropped a button down there. It spends all day staring at where it isn't. I can't take any more.",
			thanks:
				"It took it and left without a word. It's happy. So am I, and it doesn't show on me either.",
		},
		third: {
			ask: "The raven says “{$name}” before breakfast. When it says a name, it ends badly for someone. Let that be {$name}.",
			thanks: "The raven said something else today. It said “bread”. It was a beautiful morning.",
		},
	},
	"adventurer-15": {
		accepted: "Very kind. I'll tell my neighbors. They'll be speechless.",
		declined: "Not at all. If my job teaches anything, it's not to rush people.",
		waiting: "Take it easy. Where I work, nobody arrives late.",
		first: {
			ask: "A neighbor of mine is coming apart. A few bones are missing. They needn't be his own, he isn't fussy.",
			thanks: "They're a bit big for him. He's delighted. He says he's tall at last.",
		},
		second: {
			ask: "I lent my shovel out down there. They don't return things, but not out of malice: they get distracted. Would you fetch it?",
			thanks: "My shovel. And clean, see? I told you they aren't bad.",
		},
		third: {
			ask: "{$name} lets nobody rest. It comes in, makes noise and kicks the headstones. My neighbors have trouble getting back to sleep.",
			thanks: "Total silence. They all thank you, in their own way: nobody said a thing.",
		},
	},
	"adventurer-16": {
		accepted: "Good. If a door is stuck, push on the hinge side. The hinge helps.",
		declined: "That's fine. A path closed today opens tomorrow. That's the trade.",
		waiting: "Follow your path. I'll sweep this one meanwhile.",
		first: {
			ask: "I open a way and {$name} closes it. I open it, it closes. I can handle the stones. Not both at once.",
			thanks: "The way is open. When you pass there you won't notice anything. That's the point.",
		},
		second: {
			ask: "One of my grandmother's hammers is still down there. Iron remembers, so it's waiting for me. But I don't like to keep it waiting.",
			thanks: "Here it is. Tell it good morning. ...There. Now it knows you.",
		},
		third: {
			ask: "Teo was holding a door while I fitted the hinge. I went to get a nail. I think he's still holding it.",
			met: "Can I let go now? Sure? It's just that Dayo said “one minute”. ...It wasn't an important door, was it?",
			thanks:
				"He was still holding it? He has the makings of a hinge. I'll pay him for the whole minute.",
		},
	},
	"adventurer-17": {
		accepted: "Thank you. Monday thanks you too. That thing with your sleeve means thank you.",
		declined: "Never mind. Monday didn't want to go either. And I asked nicely.",
		waiting: "I'm counting meanwhile. One, two, Monday, four...",
		first: {
			ask: "I counted the flock twice and I'm one short. It's Tuesday. Tuesday is small, and follows anyone who seems to know the way.",
			thanks:
				"Tuesday! Followed you all the way? Then you seem to know where you're going. Now it adds up.",
		},
		second: {
			ask: "{$name} is prowling around the flock. The wolf growled, which is how it asks you for a favor. I'm asking with words.",
			thanks:
				"The wolf stopped growling. It looked at you and lay down. You don't know what that's worth.",
		},
		third: {
			ask: "This wool is for Rufo. He says he sells it, but I've seen him: he stuffs it in his shirt. It's cold down there.",
			met: "Wool, yes, to sell. Very good stock. ...Olwen saw me? Well. It's just that it's cold.",
			thanks: "He admitted it? Next time I'll send him a vest and we won't say a word.",
		},
	},
	"adventurer-18": {
		accepted: "Thank you! I'd carve you a “safe journey”, but I'm not sure how many J's it has.",
		declined:
			"That's fine. Nothing's carved in stone. Well, with me nearly everything is. But not this.",
		waiting: "There's time. Meanwhile I'm correcting a stone. It's bigger than last time I looked.",
		first: {
			ask: "I lost my hammer next to a stone that says “do not forgett the hammer”. I carved it. You can tell.",
			thanks: "The hammer! And the stone was still there? Good. It's one of my best.",
		},
		second: {
			ask: "It's a stone for Elvira's door. It says “Elvira”, that's all. I checked the spelling four times.",
			met: "“Elvirra”. With two R's. ...Don't tell him. It's the prettiest door on the whole floor.",
			thanks: "She liked it? Did she mention the spelling? No? I checked it four times!",
		},
		third: {
			ask: "I carved a milestone that says “beware of {$name}”. It's already lost a corner. I'd rather change the text.",
			thanks: "Now it says “nobody here”. It's the first cheerful milestone I've made.",
		},
	},
	"adventurer-19": {
		accepted: "Magnificent! I'd weep, but I'm saving my tears for the second act.",
		declined: "Oh, the pain! No, I'm lying. Was it good? Pain is what I practice most.",
		waiting:
			"The audience is waiting. I am the audience. Take your time: I'm a very good audience.",
		first: {
			ask: "I lost my villain's mask. Without it I'm charming, and the play lasts four minutes. It's velvet. No. Wood.",
			thanks: "Ha, ha, ha! That's the villain's laugh. Did you shiver? No? I'll rehearse.",
		},
		second: {
			ask: "{$name} came on stage without a cue, and the audience fled. It was my best ending, but I can't repeat it every night.",
			thanks: "The curtain fell on {$name}. Did you bow? Tell me you bowed.",
		},
		third: {
			ask: "Teo plays a tree in my show. I told him: “find your place in the forest”. He took it very seriously.",
			met: "I'm a tree. ...Is the show over? I thought the silence was part of it. Was I good? Did you see my branches?",
			thanks:
				"Still a tree? You can't teach that. On Tuesday I'm promoting him to a bush with lines.",
		},
	},
	"adventurer-20": {
		accepted: "Great. Sorry, I wasn't looking at you, but I did hear you. Pass me that wrench?",
		declined: "Uh-huh. No problem. Wait, did you say no? Uh-huh. Still no problem.",
		waiting: "Huh? Oh, that. Whenever you can. I have eleven screws to keep me busy.",
		first: {
			ask: "A bird got away from me. A brass one, not the other kind. It goes tick, tick, tock. If it goes tock, tock, tick, count to ten before you touch it.",
			thanks:
				"Tick, tick, tock. Perfect. Somebody added a nut. I don't know who. It's a very good nut.",
		},
		second: {
			ask: "I'm copying a wing. Drawings won't do: drawings don't bend. I need real wings, the kind nobody is using.",
			thanks: "Look how it bends here. Here! Sorry. I'm shouting a wing at you.",
		},
		third: {
			ask: "This bird sings at dawn, and Elvira lives where there is no dawn. I set it to the time up here, so she'll know.",
			met: "It sings when the sun rises up there? ...I've tried to guess it for years. I'm always a little off. Put it there, close.",
			thanks: "It sang and she smiled? Then it works. And so does the bird.",
		},
	},
	"adventurer-21": {
		accepted: "Fair winds! That's thank you, on a boat. It's also goodbye. It's also hello.",
		declined: "All right. The tide goes out, the tide comes in. I'll ask you another day.",
		waiting: "No hurry. I'm talking to my fish. It's a good listener.",
		first: {
			ask: "I lost my boots. On a boat you go barefoot, and I forget I have them on. Or that I don't.",
			thanks: "My boots! And there's a crab living in one. It can stay. I'll wear the other.",
		},
		second: {
			ask: "It's a letter for Rufo. He walks every floor there is. I'm asking him if he has seen a river down there.",
			met: "A river? I sold a bucket of water once. Very fresh. ...Now that I think of it, I never asked where it came from.",
			thanks:
				"He sold a bucket of water? From down there? Then there's a river! Or a leak. But I say it's a river!",
		},
		third: {
			ask: "{$name} sleeps right where I hear the water, and snores. I can't hear the river. Will you come with me and ask for quiet?",
			thanks: "What silence! Listen. No, listen well. There. Did you hear it? That was a drop!",
		},
	},
};
