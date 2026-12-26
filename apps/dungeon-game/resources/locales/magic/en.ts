/**
 * The texts of magic in English: the spells with the effect each one gains, the menu that shows
 * them and what a grimoire says.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** The first time each thing matters, beside its button. */
	lessons: {
		cast: "Cast {$spell}",
		chant: "Chant {$spell}: it leaves at the end",
		send: {
			warrior: "Send your warrior at a foe",
			archer: "Send your archer at a foe",
			mage: "Send your mage at a foe",
			golem: "Send your golem at a foe",
		},
		hold: "Hold to aim, let go to cast",
		drag: "Drag from the button to aim",
		aim: "Aim while you walk",
		read: "Read your grimoire in the inventory",
	},
	controls: { spells: "Cast (hold to aim)", aim: "Aim your spells", stick: "Right stick" },
	back: "Go back",
	title: "Spells",
	grimoire: "Grimoire",
	empty: "Free",
	training: "A spell gains levels as it hits your foes.",
	/** What the keeper of the shop says of the grimoire of the next day. */
	tomorrow:
		"Don't tell anyone, but tomorrow I'm getting a grimoire: {$spell}. I read the cover. Only the cover!",
	/** Whether Healing can still treat a wound on the floor the character is on. */
	mends: {
		ready: "It can still treat a wound on this floor.",
		used: "It has already treated a wound on this floor.",
	},
	toRead: "Read it to learn the spell.",
	level: "Level {$level}",
	next: "At level {$level}: {$effect}",
	complete: "It has all its effects. Only its damage grows now.",
	cost: "Mana {$mana}",
	cooldown: "Wait {$seconds} s",
	chant: "It takes time to chant. A roll or a wound cuts it short.",
	learn: "Learn {$spell}",
	learned: "You learned {$spell}.",
	known: "You already know {$spell}.",
	full: "You can hold three spells. Forget one to learn {$spell}.",
	forget: "Forget {$spell}, level {$level}",
	forgetTitle: "Forget {$spell}?",
	forgetNote: "You will lose everything you trained. Learning it again starts from level 1.",
	forgetConfirm: "Forget it and learn {$spell}",
	improved: "{$spell} is now level {$level}.",
	improvedEffect: "{$spell} is now level {$level}. {$effect}",
	elements: {
		fire: "Fire",
		ice: "Ice",
		lightning: "Lightning",
		wind: "Wind",
		earth: "Earth",
		light: "Light",
		darkness: "Darkness",
		necromancy: "Necromancy",
	},
	ranks: { basic: "Basic", advanced: "Advanced", superior: "Superior" },
	spells: {
		fireball: {
			name: "Fireball",
			about: "A ball of fire that hits the first foe it meets.",
			effects: { burn: "It burns.", explode: "It explodes when it lands." },
		},
		"wall-of-flames": {
			name: "Wall of Flames",
			about: "A wall of fire that hurts whoever crosses it.",
			effects: {
				burn: "It burns.",
				reach: "The wall is longer.",
				push: "It pushes back whoever touches it.",
			},
		},
		meteor: {
			name: "Meteor",
			about: "A rock from the sky, with a large explosion.",
			effects: {
				burn: "It burns.",
				stun: "It stuns.",
				area: "It leaves fire on the floor.",
				multiply: "Three meteors fall.",
			},
		},
		shard: {
			name: "Shard",
			about: "A fast splinter of ice that flies far.",
			effects: { slow: "It slows.", pierce: "It goes through foes." },
		},
		blizzard: {
			name: "Blizzard",
			about: "A storm of snow that hurts whoever stays inside.",
			effects: {
				slow: "It slows.",
				reach: "It covers more ground.",
				chase: "It follows the nearest foe.",
			},
		},
		"ice-prison": {
			name: "Ice Prison",
			about: "Ice that holds a foe still, and hurts it when it breaks.",
			effects: {
				slow: "It slows whoever gets out.",
				explode: "The ice explodes when it breaks.",
				area: "It leaves ice on the floor.",
				multiply: "It holds up to three groups of foes.",
			},
		},
		spark: {
			name: "Spark",
			about: "Cheap and very quick, with a short reach.",
			effects: { stun: "It stuns for a moment.", multiply: "Three sparks leave at once." },
		},
		"chain-lightning": {
			name: "Chain Lightning",
			about: "Lightning that jumps from one foe to the next.",
			effects: {
				stun: "It stuns.",
				reach: "It reaches more foes.",
				mana: "Each foe it reaches gives you mana.",
			},
		},
		storm: {
			name: "Storm",
			about: "Lightning falls on the foes in the room for a while.",
			effects: {
				stun: "It stuns.",
				push: "It pushes.",
				area: "It leaves the floor charged.",
				multiply: "Twice as much lightning falls.",
			},
		},
		gust: {
			name: "Gust",
			about: "A blade of wind that cuts and pushes.",
			effects: {
				push: "It pushes harder.",
				pierce: "It goes through foes.",
			},
		},
		whirlwind: {
			name: "Whirlwind",
			about: "A whirlwind that drags the foes around it to its center.",
			effects: {
				slow: "It slows.",
				reach: "It covers more ground.",
				chase: "It follows the nearest foe.",
			},
		},
		hurricane: {
			name: "Hurricane",
			about: "It turns around you and moves with you, and hits and pushes whoever comes close.",
			effects: {
				push: "It pushes harder.",
				stun: "It stuns whoever it touches first.",
				mana: "Each hit gives you mana.",
				multiply: "Two smaller ones leave it to chase foes.",
			},
		},
		rock: {
			name: "Rock",
			about: "A heavy stone, slow and strong.",
			effects: {
				stun: "It stuns for a moment.",
				explode: "It bursts into splinters when it lands.",
			},
		},
		spikes: {
			name: "Spikes",
			about: "A line of stone that rises from the floor ahead.",
			effects: {
				slow: "It slows.",
				reach: "The line is longer.",
				push: "It pushes foes back.",
			},
		},
		"ray-of-light": {
			name: "Ray of Light",
			about: "A quick ray that flies very far.",
			effects: {
				stun: "It dazzles for a moment.",
				bounce: "It bounces to another foe, or off a wall.",
			},
		},
		sanctuary: {
			name: "Sanctuary",
			about:
				"A lit circle that hurts foes and gives stamina to whoever casts it, while they stand inside.",
			effects: {
				stamina: "It gives more stamina.",
				reach: "It covers more ground.",
				mana: "It gives mana too.",
			},
		},
		healing: {
			name: "Healing",
			about:
				"A burst of light that hurts the foes around you and treats a wound, once on each floor of a trip.",
			effects: {
				stun: "It dazzles.",
				reach: "It reaches further.",
				stamina: "It gives you stamina.",
				multiply: "It treats two wounds.",
			},
		},
		"venom-dart": {
			name: "Venom Dart",
			about: "A dart that poisons whoever it hits.",
			effects: {
				slow: "It slows.",
				multiply: "Three darts leave at once.",
			},
		},
		mist: {
			name: "Mist",
			about: "A cloud that poisons, where foes lose sight of you.",
			effects: {
				slow: "It slows.",
				reach: "It covers more ground.",
				chase: "It follows the nearest foe.",
			},
		},
		eclipse: {
			name: "Eclipse",
			about: "The room goes dark for a while: foes take damage and hit less hard.",
			effects: {
				slow: "It slows.",
				poison: "It poisons.",
				stamina: "Each hit gives you stamina.",
				explode: "The dark bursts when it ends.",
			},
		},
		golem: {
			name: "Golem",
			about: "Calls a golem of stone: slow and tough, and foes turn to it.",
			effects: {
				push: "Its blows push.",
				stun: "Its blows stun now and then.",
				area: "Strikes the ground and hits everyone around it.",
				explode: "Bursts into stones when it falls.",
			},
		},
		"skeleton-warrior": {
			name: "Skeleton Warrior",
			about:
				"Calls a skeleton with a sword and a shield. Its shield stops part of what comes from the front.",
			effects: {
				endure: "Takes more hits.",
				reflect: "Gives back part of what its shield stops.",
			},
		},
		"skeleton-archer": {
			name: "Skeleton Archer",
			about: "Calls a skeleton with a bow that shoots from far away and steps back from foes.",
			effects: {
				pierce: "Its arrows go through a foe and reach the one behind.",
				multiply: "Shoots two arrows at once.",
				stun: "Its arrows stun now and then.",
			},
		},
		"skeleton-mage": {
			name: "Skeleton Mage",
			about: "Calls a skeleton that throws darkness from a distance.",
			effects: {
				poison: "Its darts poison.",
				multiply: "Throws two darts at once.",
				explode: "Its darts explode.",
				chase: "Its darts follow their target.",
			},
		},
	},
};
