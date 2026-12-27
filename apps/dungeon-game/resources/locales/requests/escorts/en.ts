/**
 * The words of the neighbors who ask to be taken to a floor in English: what they ask, why they wanted to
 * come, told once they are there, and what they say on the way, by the moment that brings it up.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import { lines } from "../../lines";

export default {
	"neighbor-1": {
		ask: "I want to go to floor {$floor}, and I don't have the legs to go alone. I won't tell you why. I'll tell you there. Will you take me?",
		accepted: "I'll wait beside the entrance. I know where it is.",
		waiting: "Here I am, beside the entrance. I have a forty-year head start.",
		arrived:
			"On every floor we reached, Aurora scratched our names on the wall. This was one I had left to read. That's it. I'll climb slowly, don't wait up.",
		lines: {
			joined: lines(
				"Shall we? I'll set the pace. Slow.",
				"Forty years since I came down. Same creaks.",
			),
			dark: lines("The dark used to be brighter.", "Still there? Say something, I can't see."),
			style: lines("I know this wall. I think.", "They did change something here. The smell."),
			"foe-near": lines(
				"That one wasn't here in my day.",
				"I'll stand still. I'm very good at it.",
			),
			boss: lines(
				"Nobody ever beat that one. That I know of.",
				"In my day we greeted it from afar.",
			),
			"hero-hurt": lines("Hey! I'm depending on you!", "Sit down a while. I always say that."),
			hurt: lines("Ow! I'll feel that until autumn.", "Hey! Some respect for your elders!"),
			kneeling: lines("I'll sit a while. Not by choice.", "It's the knee. No, the other one."),
			helped: lines("Thank you. Up, bit by bit.", "What a steady hand. I had one like it."),
			arriving: lines("It's here. The air is the same.", "Wait. Let me look at the wall."),
			leaving: lines(
				"Not this time either. Forty years now.",
				"They're taking me. Another day, maybe.",
			),
		},
	},
	"neighbor-2": {
		ask: "I need to get to floor {$floor} with this empty jar. It's for the dough. Don't make that face: I'd go deeper for good bread. Will you take me?",
		accepted: "Good! I'll get the jar and wait at the entrance.",
		waiting: "Here I am, with the jar. Don't open it.",
		arrived:
			"See? I open the jar and that's it. A starter is made of air, and nobody ever breathed this one. This bread will have a story!",
		lines: {
			joined: lines("Jar, apron, courage. I have it all.", "You go first. I'll mind the jar."),
			dark: lines("Blacker than the back of the oven.", "I can't see the end of my nose."),
			style: lines(
				"Dough wouldn't rise here if you prayed.",
				"So damp. The crust is a lost cause.",
			),
			"foe-near": lines("That one's coming hungry!", "I'm not bread. I'm not bread!"),
			boss: lines("That could eat a whole bakery!", "What a mouth. And it can't even chew."),
			"hero-hurt": lines("You're falling apart like crumbs!", "Eat something! I have a roll!"),
			hurt: lines("Ow! I've been kneaded!", "Mind the jar!"),
			kneeling: lines("I sank like a sponge cake.", "Hold the jar. Then hold me."),
			helped: lines("Risen again! Thank you.", "You've earned bread for a month."),
			arriving: lines("This air! This is the one!", "Nobody move, I'm opening the jar."),
			leaving: lines(
				"Home with an empty jar. What a shame.",
				"I'm off. The oven won't mind itself.",
			),
		},
	},
	"neighbor-4": {
		ask: "I want to go to floor {$floor}. Yes, me. Don't ask twice, or I'll say no the second time. Will you take me? Say no. No, say yes.",
		accepted: "Yes? Oh dear. All right. I'll go to the entrance before I regret it.",
		waiting: "Still here. I've counted the way out nine times.",
		arrived:
			"It's... a wall. Years of dreaming about what was down here, and it's a wall. Tonight I'll sleep. With just one lamp, maybe.",
		lines: {
			joined: lines(
				"I'm behind you. Far behind. Not that far.",
				"I brought three lamps. It's not enough.",
			),
			dark: lines("This is worse than the cellar.", "Was that you? Tell me that was you."),
			style: lines("It's different. Different is worse.", "Touch nothing. I'm touching nothing."),
			"foe-near": lines("There! There, there, there!", "It didn't see me. Did it? It did."),
			boss: lines(
				"I dreamed about that. It was smaller.",
				"My eyes are shut. Tell me when it's over.",
			),
			"hero-hurt": lines(
				"Don't fall! I don't know the way back!",
				"You're bleeding! I need to sit down!",
			),
			hurt: lines("I knew it! I knew this would happen!", "Ow! ...Oh. I thought it hurt more."),
			kneeling: lines("I saw this coming.", "Tell my lamp that I loved it."),
			helped: lines(
				"Am I alive? Are you sure? Look again.",
				"Thank you. I'm shaking, but standing.",
			),
			arriving: lines("Is this it? Is this all? Just this?", "I made it. Me. Down here. Me."),
			leaving: lines(
				"They're taking me home. A pity. A relief.",
				"I nearly made it. Nearly is a lot.",
			),
		},
	},
	"neighbor-5": {
		ask: "I'm taking this blanket to floor {$floor}. It weighs little, and I walk well. We both look after people, so we'll get along. Shall we?",
		accepted: "Then sleep first. I'll be beside the entrance, with the blanket.",
		waiting: "Here I am. Did you sleep? Let me see that face.",
		arrived:
			"The blanket stays here, folded. Somebody will fall on this floor, and when they wake up, they'll know that people at home thought of them.",
		lines: {
			joined: lines("Wrap up, it's chilly down there.", "Slowly. Nobody is chasing us. Yet."),
			dark: lines("No wonder they come back so pale.", "Give me your hand a second. There."),
			style: lines("And who does the sweeping here?", "Nobody could sleep well here."),
			"foe-near": lines("That one hasn't eaten. You can tell.", "I'll crouch here. You stay calm."),
			boss: lines("Nobody ever tucked that one in.", "So big. And barefoot."),
			"hero-hurt": lines(
				"Look at the state of you! Back, back!",
				"I'm cleaning that wound. Later.",
			),
			hurt: lines(
				"Ow! It's nothing. Don't look like that.",
				"I have bandages. You keep looking ahead.",
			),
			kneeling: lines("I'll rest a little. Don't you rush.", "Easy now. I'll use the blanket."),
			helped: lines(
				"Thank you. I can tell you slept well.",
				"I'm fine. And you? Does anything hurt?",
			),
			arriving: lines("This corner will do. It's sheltered.", "Here. Help me fold the blanket."),
			leaving: lines(
				"I'll keep the blanket. Another time.",
				"You go up and sleep, do you hear me?",
			),
		},
	},
	"neighbor-6": {
		ask: "I have to take a flower to floor {$floor}. Nobody else can take it for me. I promise not to get in the way, or cry too much. Will you come with me?",
		accepted: "Thank you. I'll cut the prettiest one and wait at the entrance.",
		waiting: "I'm beside the entrance. The flower is still fresh.",
		arrived:
			"My sister went down and never came back, and nobody could tell me from which floor. So I leave a flower on each one. This one has hers now. Thank you.",
		lines: {
			joined: lines("The flower goes in water. I go with you.", "Týr is watching us. Or the wall."),
			dark: lines("No flower would open here.", "She came down with less light than this."),
			style: lines("How odd. It's almost pretty.", "Did she pass here? I'll never know."),
			"foe-near": lines(
				"Don't step on its shadow. Oh, it's coming.",
				"I'll stay still, like a plant.",
			),
			boss: lines("I hope she never saw that.", "I never saw such a big thing with no roots."),
			"hero-hurt": lines("No! Not somebody else too!", "Please, take one step back. Just one."),
			hurt: lines("Ow! The flower is fine. I'm so-so.", "A thorn. Only a thorn."),
			kneeling: lines("I bent. I didn't break.", "Look after the flower, please."),
			helped: lines("Thank you. I still have a stem.", "You watered me just in time."),
			arriving: lines("Here. Beside the wall.", "We're here. Speak softly, please."),
			leaving: lines("Then this one has no flower. For now.", "I'll cut another. And another."),
		},
	},
};
