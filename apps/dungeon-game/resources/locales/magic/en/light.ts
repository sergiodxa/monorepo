/**
 * The texts of light in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Light",
	spells: {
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
		"light-elemental": {
			name: "Light Elemental",
			about:
				"Calls a being that lights the room, dazzles foes and gives stamina back. It hardly attacks.",
			effects: {
				stamina: "It gives more stamina.",
				reach: "Its flash reaches further.",
				mana: "It gives mana too.",
				stun: "Its flash stuns now and then.",
			},
		},
	},
	send: {
		"light-elemental": "Send your being of light at a foe",
	},
};
