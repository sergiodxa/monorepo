/**
 * The words of the board in the street: what each notice says of the wanderer, of an outbreak, of a rare foe
 * and of somebody who asks for help.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	title: "Notices",
	leave: "Step away",
	empty: "Nothing to tell today. New notices go up in the morning.",
	/** Where a request is accepted, while there is any. */
	help: "To help somebody, talk to them.",
	floor: "Floor {$floor}",
	wanderer: {
		tomorrow: "A wanderer comes tomorrow",
		today: "A wanderer is here today",
		text: "The {$one}, only on day {$day}. Beat it and what it leaves is yours: a good piece of equipment, a gem and a large crystal.",
	},
	outbreak: {
		title: "Outbreak",
		text: "The floor is full of {$many}.",
		pays: "Evaristo pays for clearing it: ask at the counter of the Guild.",
		taken: "You have the job of clearing it.",
	},
	king: {
		title: "A floor taken",
		text: "The {$one} took the floor. Its rooms fill again until it falls, and it stands before the stairs down.",
		pays: "Evaristo pays for bringing it down: ask at the counter of the Guild.",
		taken: "You have the job of bringing it down.",
	},
	rare: {
		title: "Rare foe",
		text: "There's one {$one} of another color. It always leaves a part and a good crystal.",
	},
	request: {
		title: "{$from} asks for help",
		inside: "At the Guild today.",
		foe: "Wants somebody to beat the {$one} {$name}.",
		bring: "Needs what {$count} {$many} leave: {$part}. They live on that floor.",
		find: "Wants {$thing} back from down there.",
		meet: "Is looking for {$who}, who went down and is late.",
		deliver: "Wants to send {$thing} to {$who}.",
		escort: "Wants somebody to go with them to that floor.",
	},
};
