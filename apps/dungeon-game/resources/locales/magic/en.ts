/**
 * The texts of magic in English: the nine spells with the effect each one gains, the menu that shows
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
	},
};
