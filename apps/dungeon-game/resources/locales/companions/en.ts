/**
 * What each adventurer says in the dungeon while they go with the character, in English, by the moment that
 * brings it up. A line fits in a bubble over their head on an upright phone.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { lines } from "../lines";

export default {
	"adventurer-1": {
		joined: lines("Relax! Ragnar is here!", "You go first. Out of courtesy."),
		style: lines(
			"I know this place. From afar.",
			"I won my best battle here. Or very near.",
			"I pictured it smaller.",
		),
		boss: lines("It was shorter in my story.", "Ha! ...You see that too, right?"),
		"team-blow": lines(
			"That one goes in the story!",
			"I started it! Let it be known!",
			"Just like in my tales!",
		),
		"hero-hurt": lines("Behind my shield! Now!", "Hey! Don't leave me without an audience!"),
		"worn-armor": lines(
			"Your armor is about to break. Mine never does!",
			"I took a thousand blows in armor that bad.",
		),
		"worn-weapon": lines(
			"That weapon won't last another battle.",
			"Your weapon is breaking. I broke ten that way.",
		),
		"last-potion": lines(
			"One potion left. I don't need it. Almost.",
			"A single potion! Just like my best story.",
		),
		kneeling: lines("I didn't fall. I'm... resting.", "Don't tell anyone about this part."),
		helped: lines("I was just about to get up.", "Thanks. Really. Don't tell Ingrid."),
		leaving: lines("Get the big table ready!", "I tell it, all right? You nod."),
	},
	"adventurer-2": {
		joined: lines(
			"I brought a pencil. And arrows. In that order.",
			"You walk. I'll count the steps.",
		),
		style: lines(
			"This wasn't on the map. Now it is.",
			"Nice place not to get lost in.",
			"Three ways out. One good one.",
		),
		boss: lines("I'll draw it smaller.", "I put a skull on the map. For a reason."),
		"team-blow": lines(
			"Precise. It almost looks planned.",
			"Noted: that works.",
			"Good angle. Yours too.",
		),
		"hero-hurt": lines("Your map ends there. Move.", "There's one safe corner. That one. Go."),
		"worn-armor": lines(
			"Your armor has more cracks than my map.",
			"I measured the crack in your armor. It's long.",
		),
		"worn-weapon": lines(
			"Your weapon hasn't far left to go.",
			"Your weapon is about to break. Noted, in red.",
		),
		"last-potion": lines(
			"Potions: one. I counted three times.",
			"One potion. Let's mark the way out.",
		),
		kneeling: lines("Mark this spot. With an X.", "A miscalculation. Mine, for once."),
		helped: lines("I'll rub out the X, then.", "Thanks. I'll pick up where I was."),
		leaving: lines("The way out is the way in.", "Four pages and nobody dead. Good day."),
	},
	"adventurer-3": {
		joined: lines(
			"I'm beside you. Slowly, but beside you.",
			"One eye is enough, if you look well.",
		),
		style: lines(
			"Step where I step.",
			"It was the same years ago. I wasn't.",
			"First we listen. Then we go in.",
		),
		boss: lines(
			"No need for haste. Need for a cool head.",
			"That one doesn't forgive. Give it no cause.",
		),
		"team-blow": lines(
			"Good. No rushing.",
			"That's how you get home.",
			"Good blow. Back to your place.",
		),
		"hero-hurt": lines("Fall back. I'll hold the door.", "I lost someone here once. Not you."),
		"worn-armor": lines(
			"That armor won't hold much longer.",
			"Look at your armor. I can see it with one eye.",
		),
		"worn-weapon": lines(
			"Your weapon is tired. Go easy on it.",
			"That weapon breaks soon. Keep another at hand.",
		),
		"last-potion": lines(
			"One potion. Save it for the way back.",
			"Only one potion left. No shame in going up.",
		),
		kneeling: lines("Go on. I'll watch your back.", "The knee. Always the same one."),
		helped: lines("You have a steady hand. Thank you.", "Then today wasn't the day."),
		leaving: lines(
			"Nobody stayed below. That's enough.",
			"I'm making soup tonight. Sorry in advance.",
		),
	},
	"adventurer-4": {
		joined: lines(
			"Present. You? Very good. Let's go.",
			"Rule one: we come back. There's no rule two.",
		),
		style: lines(
			"Where's the way out? Exactly. Good.",
			"New topic. Pay attention. You, I mean.",
			"Look at everything. Touch little.",
		),
		boss: lines("This will be on the exam.", "First see how it hits. Then hit it."),
		"team-blow": lines(
			"Very good! Teamwork!",
			"I'm teaching that one in class.",
			"A group project. Excellent.",
		),
		"hero-hurt": lines("Recess! Get behind me!", "Retreating earns points too."),
		"worn-armor": lines(
			"Your armor is failing. It needs mending.",
			"Attention: that armor is breaking. Who minds it?",
		),
		"worn-weapon": lines(
			"Your weapon won't make it to the end of term.",
			"Question: what do you do if that weapon breaks?",
		),
		"last-potion": lines(
			"One potion left. Easy sum. I don't like it.",
			"One potion. That is a review, not a plan.",
		),
		kneeling: lines("Today... the teacher is absent.", "Let this be an example."),
		helped: lines("Ten out of ten. With honors.", "You learned it better than I did."),
		leaving: lines("Taking attendance... Nobody missing.", "Homework: sleep eight hours."),
	},
	"adventurer-5": {
		joined: lines("I brought soup. And a hammer.", "Have you eaten? Good. Let's go!"),
		style: lines(
			"It smells like it needs salt.",
			"Good place for a fire. Later.",
			"I wonder what people eat here.",
		),
		boss: lines("I don't have a pot for that.", "Phew. Three days won't make that tender."),
		"team-blow": lines("Order up!", "Done to a turn!", "One stirs and one serves!"),
		"hero-hurt": lines("Eat something! A potion, anything!", "Nobody goes missing from my table!"),
		"worn-armor": lines(
			"Your armor is softer than a stew.",
			"The bottom is about to fall out of that armor.",
		),
		"worn-weapon": lines(
			"Your weapon is overdone. It's about to break.",
			"That weapon is done. One more hit and it's gone.",
		),
		"last-potion": lines(
			"One potion left. And soup! It's not the same.",
			"Just one potion. Serve it when it's needed.",
		),
		kneeling: lines("Turn my flame down... a little while.", "Somebody watch the soup."),
		helped: lines("You've earned seconds!", "There. Boiling again."),
		leaving: lines("Set the table!", "Four stools. One of them is yours."),
	},
	"adventurer-6": {
		joined: lines("I bet on us. No pressure.", "Shall we run? I'm already running."),
		style: lines(
			"Oh, people have to hear about this!",
			"Five coins says there's a trap.",
			"I never delivered here. Now I see why.",
		),
		boss: lines("Twenty to one. My money's on us!", "That one won't sign the receipt."),
		"team-blow": lines("Delivered!", "That paid double!", "Ha! Did you see? Say you saw!"),
		"hero-hurt": lines("Run! It's my best advice!", "Hey! I have money on you!"),
		"worn-armor": lines(
			"Ten to one your armor breaks.",
			"Your armor won't make the next delivery.",
		),
		"worn-weapon": lines(
			"I won't bet on your weapon. It's about to break.",
			"Watch it! Your weapon is breaking. Sure tip.",
		),
		"last-potion": lines("Last potion! Don't bet it.", "One potion. I don't like those odds."),
		kneeling: lines("Delivery... delayed.", "I had nothing riding on this."),
		helped: lines("I owe you one! Write it down: one.", "Whoever bet on you just got paid."),
		leaving: lines("First one out! Sorry. Habit.", "Everyone will know by dinner."),
	},
	"adventurer-7": {
		joined: lines("One is most grateful for the invitation.", "Allow one to go first. Pardon."),
		style: lines(
			"Excuse us, if anyone's in.",
			"Such a place. One should wipe one's feet.",
			"One, two. That warms one up.",
		),
		boss: lines(
			"One will have to raise one's voice.",
			"A pleasure. One is about to hit you. Pardon.",
		),
		"team-blow": lines("How kind!", "One, two... and you're the three!", "After you. Perfect!"),
		"hero-hurt": lines(
			"Pardon! One is stepping in between!",
			"Please, breathe. One will see to this.",
		),
		"worn-armor": lines(
			"Pardon me: your armor is about to break.",
			"One hates to intrude, but that armor creaks.",
		),
		"worn-weapon": lines(
			"With respect: your weapon hasn't a round left.",
			"One notices your weapon is breaking. Sorry.",
		),
		"last-potion": lines(
			"One potion left. One insists: it is for you.",
			"One counted the potions. There is one. Sorry.",
		),
		kneeling: lines("One requests... the count of ten.", "Pardon the trouble. One fell over."),
		helped: lines(
			"Nine and a half. One owes you the fight.",
			"One can't thank you enough. Thank you.",
		),
		leaving: lines("It was an honor. One insists.", "One will get the door. After you."),
	},
	"adventurer-8": {
		joined: lines("Let's go.", "Two axes. Enough."),
		style: lines("Too warm here.", "Seen worse.", "Odd silence. Careful."),
		boss: lines("Big. Good.", "That one's mine. Fine. Ours."),
		"team-blow": lines("Good.", "Yes.", "Again."),
		"hero-hurt": lines("Back. Me.", "Don't fall. It's cold down there."),
		"worn-armor": lines("Your armor. It's breaking.", "Broken armor lets the cold in. Careful."),
		"worn-weapon": lines("Your weapon. It's breaking.", "That weapon won't last. I have two."),
		"last-potion": lines("One potion. No more.", "One potion left. Enough, if you hit first."),
		kneeling: lines("One moment.", "Annoying. That's all."),
		helped: lines("Thanks. I remember these things.", "Good. We go on."),
		leaving: lines("Good hunt.", "I'd go with you again. There. I said it."),
	},
	"adventurer-9": {
		joined: lines(
			"Yes! Yes! Let's go! Are we there yet?",
			"I have a plan! It's secret! It's running!",
		),
		style: lines(
			"Wow! There's an echo! Echo! Echo!",
			"Fermín never told me about this!",
			"I want to see it all! That first!",
		),
		boss: lines("It's huge! It's so good!", "Fermín said no! But he's not here!"),
		"team-blow": lines("Boom! Did you see? Boom!", "We're thunder!", "Again! Again! Again!"),
		"hero-hurt": lines("No, no, no! Look out!", "I'll distract them! Hey! Over here!"),
		"worn-armor": lines(
			"Your armor! It's breaking! I saw it move!",
			"I can see your clothes through your armor! Look!",
		),
		"worn-weapon": lines(
			"Your weapon! It went crack! I heard it!",
			"Your weapon's breaking! Can I have it after?",
		),
		"last-potion": lines(
			"One potion! One! I counted right! One!",
			"One potion left! Fermín would say go back!",
		),
		kneeling: lines("I'm fine! I'm not fine!", "Don't tell Fermín, okay?"),
		helped: lines("I knew you'd come! I knew it!", "I can go! I can go! Come on!"),
		leaving: lines("Lamp, we're back! Look!", "Tomorrow too? Say yes!"),
	},
	"adventurer-10": {
		joined: lines("I'll take notes. You just be yourself.", "A new chapter. A long one, I hope."),
		style: lines(
			"This is one enormous footnote.",
			"Look how the stone pulses.",
			"My book says nothing's here. Oops.",
		),
		boss: lines("A primary source. With teeth.", "Say you saw that. I need a witness."),
		"team-blow": lines("See figure one.", "Verified.", "That deserves a footnote."),
		"hero-hurt": lines("No! I haven't quoted you yet!", "Stop bleeding, I can't write like this."),
		"worn-armor": lines(
			"Your armor: single copy, poor condition.",
			"Margin note: your armor is about to break.",
		),
		"worn-weapon": lines(
			'I quote: "crack". Source: your weapon.',
			"Your weapon has reached its last pages.",
		),
		"last-potion": lines(
			"Potions: one. See also: danger.",
			"One potion left. Let's not go out of print.",
		),
		kneeling: lines("Erratum... I fell.", "Somebody finish the paragraph."),
		helped: lines("Correction: I'm still here.", "You're moving up in the acknowledgments."),
		leaving: lines("Ten pages. Eight legible.", "End of chapter. Such a good ending."),
	},
	"adventurer-11": {
		joined: lines("What a lovely wind for going down!", "I tied a ribbon on you. For luck."),
		style: lines(
			"Feel that? The air is different here.",
			"A kite would be so bored here.",
			"That breeze comes from somewhere.",
		),
		boss: lines("That moves so much air.", "Big ones fall to a side wind."),
		"team-blow": lines("It flew!", "Wind at our backs!", "So lovely when it blows together!"),
		"hero-hurt": lines(
			"Let go of everything and step back!",
			"Breathe. The air's still on your side.",
		),
		"worn-armor": lines(
			"The wind gets in through your armor.",
			"Your armor hangs by a string. I know strings.",
		),
		"worn-weapon": lines(
			"Your weapon is about to break. I hear it whistle.",
			"That weapon will fly to pieces on you.",
		),
		"last-potion": lines(
			"One potion left. Don't let the wind take it.",
			"One potion alone, like a cloud on a clear day.",
		),
		kneeling: lines("My string snapped.", "I ran out of wind."),
		helped: lines("Up again! Thank you.", "You gave me some string. Literally."),
		leaving: lines("Sky! Look! All that sky!", "Tomorrow we'll fly it together."),
	},
	"adventurer-12": {
		joined: lines("Come, my dear. Step by step.", "I brought potatoes. You never know, dear."),
		style: lines(
			"Excuse us, earth. Just passing through.",
			"Something could grow here. With love.",
			"Such sad soil, my dear.",
		),
		boss: lines("Oh, how big. And how badly raised.", "It treads hard. And never asks first."),
		"team-blow": lines(
			"Harvested, my dear!",
			"Together it yields more!",
			"That's how you pull a weed!",
		),
		"hero-hurt": lines("Get behind me, my dear!", "None of that, my dear. Drink something."),
		"worn-armor": lines(
			"Your armor is breaking, my dear.",
			"That armor is dry as August dirt, my dear.",
		),
		"worn-weapon": lines(
			"Your weapon won't see the harvest, my dear.",
			"Oh, my dear, that weapon is about to break.",
		),
		"last-potion": lines(
			"You have one potion left, my dear. Mind it.",
			"Only one potion. Potatoes won't make up for it.",
		),
		kneeling: lines(
			"The earth is calling me for a while.",
			"I've planted myself, dear. By accident.",
		),
		helped: lines("Thank you, my dear. I've sprouted again.", "What good hands you have."),
		leaving: lines(
			"Thank you, earth, for giving us back.",
			"Come home, my dear. There are potatoes.",
		),
	},
	"adventurer-13": {
		joined: lines("Good day! I'll carry the light.", "Good day! You say it down here too."),
		style: lines(
			"It needs a lamp. Or nine.",
			"Good day! ...I like to greet it anyway.",
			"So dark. No wonder they're cross.",
		),
		boss: lines("Good day! ...No, it was not a good day.", "I think it woke up badly."),
		"team-blow": lines("Brilliant!", "What a good reflection!", "A pleasure to see!"),
		"hero-hurt": lines("Come into the light! Here, with me!", "Steady. You're still shining."),
		"worn-armor": lines(
			"Good day! Your armor is coming apart.",
			"In this light I can see the cracks in your armor.",
		),
		"worn-weapon": lines(
			"Your weapon hardly shines. It's about to break.",
			"There's not much wick left in that weapon.",
		),
		"last-potion": lines(
			"One potion left. A small light. It will do.",
			"Good day! There's just one potion. Sorry.",
		),
		kneeling: lines("I'm... going out a little.", "Mind my lamp, will you?"),
		helped: lines("Good day again!", "Lit once more. Thank you."),
		leaving: lines("I left one lit. For somebody else.", "Good day, sun! I missed you."),
	},
	"adventurer-14": {
		joined: lines("The raven says yes. Let's go.", "Don't touch the bottles. Any of them."),
		style: lines(
			"Something useful grows here. And poisonous.",
			"The raven dislikes it. I like it.",
			"Smells like a bad end. Not ours.",
		),
		boss: lines("The raven has already picked an eye.", "All is poison. It's a matter of size."),
		"team-blow": lines("Tidy.", "The raven approves.", "Nobody can cure that."),
		"hero-hurt": lines("Drink something. Not the green one.", "Don't die. It's so much paperwork."),
		"worn-armor": lines(
			"The raven eyes your armor. It sees holes.",
			"No cure for that armor. There is a smith.",
		),
		"worn-weapon": lines(
			"Your weapon is dying. That's my expert view.",
			"The raven wants the pieces of your weapon.",
		),
		"last-potion": lines(
			"One potion left. I won't offer you mine.",
			"One potion. The raven can count too.",
		),
		kneeling: lines(
			"Don't stare. The raven already is.",
			"How embarrassing. In front of the raven.",
		),
		helped: lines("I owe you a remedy. A good one.", "The raven left you a button. That's a lot."),
		leaving: lines("It wasn't awful. That's praise.", "The raven would come with you again."),
	},
	"adventurer-15": {
		joined: lines(
			"Pascual sends his regards. Let's go.",
			"I have the shovel. It's for everything.",
		),
		style: lines(
			"So peaceful. A very good neighborhood.",
			"My kind of people are here. You can tell.",
			"Excuse us, neighbors. Just passing.",
		),
		boss: lines("That will take a large hole.", "I've got its measurements. Roughly."),
		"team-blow": lines("Rest in peace.", "Tidy work.", "I'll supply the hole."),
		"hero-hurt": lines("I've no room for you. Get back!", "Not yet. Your stone isn't ready."),
		"worn-armor": lines(
			"Your armor is asking for a spot in my yard.",
			"That armor hasn't long. I know the signs.",
		),
		"worn-weapon": lines(
			"Your weapon will rest soon. In pieces.",
			"A few words for your weapon? Start thinking.",
		),
		"last-potion": lines(
			"One potion. After that, it's my turn.",
			"One potion left. Pascual says go up.",
		),
		kneeling: lines("Such a comfy floor. That's a bad sign.", "Tell Pascual to do the watering."),
		helped: lines(
			"Thanks. My appointment was for later.",
			"I'm back. You don't see that in my trade.",
		),
		leaving: lines("Out on our own feet. Always a surprise.", "Pascual will want to hear it all."),
	},
	"adventurer-16": {
		joined: lines("I open. You walk through.", "My grandmother said: iron first."),
		style: lines(
			"Good hinges. They knew how to make them.",
			"This path needs a broom.",
			"Listen to the stone. It's sound.",
		),
		boss: lines("That's standing in the way.", "Everything opens. That will too."),
		"team-blow": lines("The way is open!", "Good iron!", "Both on the same nail!"),
		"hero-hurt": lines("Get behind me! It's open!", "Iron bends and comes back. Come back."),
		"worn-armor": lines("Your armor has lost its rivets.", "I hear loose iron. It's your armor."),
		"worn-weapon": lines(
			"Your weapon is about to snap. I hear it.",
			"My grandmother wouldn't swing that weapon again.",
		),
		"last-potion": lines(
			"One potion left. The way out is still a door.",
			"One potion alone is one nail alone.",
		),
		kneeling: lines("My hinge is stuck.", "One minute. A real minute."),
		helped: lines("A little oil and I'm like new.", "You opened the door for me. I remember."),
		leaving: lines("We leave a clean path. That lasts.", "Close it softly, it's sleeping."),
	},
	"adventurer-17": {
		joined: lines("Counted twice. It adds up. Let's go.", "Monday stayed home. I have permission."),
		style: lines(
			"No grass here. Monday would complain.",
			"Stay close. Flocks get lost.",
			"Let's go in line. You're Tuesday.",
		),
		boss: lines("Some wolves won't be counted.", "It ate another flock. It won't eat mine."),
		"team-blow": lines("Into the pen!", "Well herded!", "One, two... and one less."),
		"hero-hurt": lines("Into the middle of the flock! Now!", "Don't spoil my count, please."),
		"worn-armor": lines(
			"Your armor has more gaps than my fence.",
			"Your armor is about to stray. Hold on to it.",
		),
		"worn-weapon": lines(
			"I counted the cracks in your weapon. Too many.",
			"That weapon won't outlast today. It's worn thin.",
		),
		"last-potion": lines(
			"I counted the potions. One. I counted again.",
			"One potion. A flock of one is very small.",
		),
		kneeling: lines("Count me too, all right?", "I've fallen behind the flock."),
		helped: lines("Now the count is right.", "Thanks. Monday will bite you less."),
		leaving: lines("Same count as going down.", "Monday will scold us. You'll see."),
	},
	"adventurer-18": {
		joined: lines("I brought the hammer. I remembered today.", "If I fall, check my spelling."),
		style: lines(
			"What good stone. Says nothing, poor thing.",
			"I'd put a milestone here. A short one.",
			"That says something. “Exit”, I think.",
		),
		boss: lines("It won't fit on one stone. Nor on two.", "Is “monster” with one N or two?"),
		"team-blow": lines("Carved!", "Full stop, new line!", "That one was well written!"),
		"hero-hurt": lines("Don't make me carve your name!", "Get back! I can't even spell it!"),
		"worn-armor": lines(
			"Your armor is missing a piece. And a letter.",
			"That armor is braking. Breaking? It's going.",
		),
		"worn-weapon": lines(
			"Your weapon has a crack. I didn't carve it.",
			"I'm writing your weapon's farewell. It's short.",
		),
		"last-potion": lines(
			"One potion left. Potion, with no S.",
			'"Potion": one left. That one I spelled right.',
		),
		kneeling: lines("Here... doesn't lie. Not yet.", "Put up a milestone so they find me."),
		helped: lines("I'll cross out what I was writing.", "Thank you. That's with a K, right?"),
		leaving: lines("I'm carving it: “we came bak”.", "A good road. I'll sign it."),
	},
	"adventurer-19": {
		joined: lines("Curtain up! Down we go.", "Today I play the brave one. Opening night."),
		style: lines(
			"What a set! A little damp.",
			"I hate this place. No: I adore it.",
			"I'd do the ghost scene here.",
		),
		boss: lines("At last, a villain with presence.", "Steal the scene. I'll distract it."),
		"team-blow": lines(
			"Bravo! Bravo to us!",
			"Unrehearsed! A lie: I rehearsed.",
			"A bow! Quickly!",
		),
		"hero-hurt": lines("It's only the first act!", "To me, beast! You, exit stage left."),
		"worn-armor": lines(
			"That costume is falling off! Your armor, I mean.",
			"Your armor is breaking. With no understudy!",
		),
		"worn-weapon": lines(
			"Your weapon is dying! It does it so well.",
			"Your weapon is about to break. I mean it.",
		),
		"last-potion": lines(
			"The last potion! What a moment. What nerves.",
			"One potion left. Save it for the finale.",
		),
		kneeling: lines("This isn't acting. ...Not this time.", "I die. No, I don't. But nearly."),
		helped: lines("An encore! They want an encore!", "Thank you. No mask on: thank you."),
		leaving: lines("The curtain falls. We go up.", "The audience wept. It was me."),
	},
	"adventurer-20": {
		joined: lines("I wound the bird up. And myself.", "Huh? We're off? Come on, come on."),
		style: lines(
			"Somebody oiled these walls. Who?",
			"Tick, tick. Hear it? I love it.",
			"Wait. No. Nothing. I'll measure it later.",
		),
		boss: lines("How many parts, I wonder? We'll see.", "It moves badly on the left. There."),
		"team-blow": lines("It meshed!", "Tick, tock, boom!", "Yes! Both parts together!"),
		"hero-hurt": lines("You're losing oil! Get back!", "I have no spare parts for you. Careful!"),
		"worn-armor": lines(
			"Your armor is losing a part. Hear it?",
			"Your armor rattles wrong. It's about to break.",
		),
		"worn-weapon": lines(
			"Tick, tick, crack. That was your weapon.",
			"That weapon won't mesh now. It's about to snap.",
		),
		"last-potion": lines("Potions: one. No spares. None.", "Eh? Yes. One potion left. One."),
		kneeling: lines("I popped... a spring.", "Got a wrench? A small one."),
		helped: lines("Tick. Tock. I work. I work!", "Good repair. Better than mine."),
		leaving: lines("The bird is singing. It's daytime.", "I have a screw left over. Is it yours?"),
	},
	"adventurer-21": {
		joined: lines("All aboard! You row and I sing.", "I'm scared. Let's go before I notice."),
		style: lines(
			"Do you hear that? Is it water?",
			"It smells damp. I love it.",
			"No waves here. How do they sleep?",
		),
		boss: lines("I've seen bigger fish. One.", "If it had fins, I'd like it better."),
		"team-blow": lines("Big wave!", "Got it! What a catch!", "You from port, me from starboard!"),
		"hero-hurt": lines("You're taking on water! Get back!", "Hold on, I'm coming with the rope!"),
		"worn-armor": lines("Your armor is taking on water!", "That armor will sink before I do."),
		"worn-weapon": lines(
			"Your weapon will break. Just like my first oar.",
			"It won't reach port. Your weapon, I mean.",
		),
		"last-potion": lines(
			"One potion left. And not one life ring!",
			"A single potion. Back to shore?",
		),
		kneeling: lines("I'm sinking... just a little.", "Man overboard... It's me."),
		helped: lines("I'm floating again! Thank you.", "You fish people better than I do."),
		leaving: lines("Land! I mean, sky!", "A calm trip. I even liked it."),
	},
	noa: {
		joined: lines("You and me. As we agreed.", "Eleven times I went down alone. Not this one."),
		style: lines(
			"I left a note here. It said to run.",
			"I know this place. It changed anyway.",
			"Look at the veins. A slow beat. Good.",
		),
		boss: lines("If it charges, step aside. I wrote you that.", "On my map it was a big circle."),
		"team-blow": lines(
			"That is how you hit me. I remember.",
			"It is nicer on this side of your weapon.",
			"At the door we did not agree this well.",
		),
		"hero-hurt": lines("Get back! I meant those notes.", "You got me out of here. My turn."),
		"worn-armor": lines(
			"Your armor is about to break. So did mine.",
			'I wrote "check your armor". I had my reasons.',
		),
		"worn-weapon": lines(
			"That weapon will break. I tried that. Don't.",
			"Your weapon won't last. Cross it off the list.",
		),
		"last-potion": lines(
			"One potion. I went on with one. Don't.",
			"You have one potion. I wrote that note too late.",
		),
		kneeling: lines(
			"Enough. Enough. ...No, not you.",
			"On my knees again. It is getting to be a habit.",
		),
		helped: lines("So this is asking for help. Noted.", "You gave me a hand last time, too."),
		leaving: lines(
			"Going up is something you learn, too.",
			"There is soup up there. It was my idea.",
		),
		camp: lines(
			"I carved my name by a fire like this. Badly.",
			"Rest. It sleeps very deep down here.",
			"A fire, soup, people. I missed this.",
		),
		door: lines(
			"Here I told you that you would not pass.",
			"All those years holding it shut. After you.",
		),
	},
};
