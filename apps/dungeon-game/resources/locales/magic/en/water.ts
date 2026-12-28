/**
 * The texts of water in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Water",
	spells: {
		"water-jet": {
			name: "Water Jet",
			about: "A jet that pushes a foe and soaks them, so lightning and ice hurt them more.",
			effects: { soak: "Soaks foes for longer.", pierce: "Goes through foes." },
		},
		geyser: {
			name: "Geyser",
			about: "The floor bubbles under a foe, and a column of water bursts. It stuns and soaks.",
			effects: {
				soak: "Soaks foes for longer.",
				reach: "Its water reaches further.",
				multiply: "Bursts under up to three foes.",
			},
		},
		"tidal-wave": {
			name: "Tidal Wave",
			about: "A wave that crosses the room and carries foes along until they crash into a wall.",
			effects: {
				soak: "Soaks foes for longer.",
				stun: "Stuns whoever crashes into a wall.",
				reach: "The wave is wider.",
				multiply: "A second wave follows the first.",
			},
		},
		cyclops: {
			name: "Cyclops",
			about:
				"Calls a son of Poseidon, huge and slow. He throws rocks from afar and stamps up close, which soaks.",
			effects: {
				soak: "His rocks soak too, and foes stay soaked for longer.",
				stun: "His blows stun now and then.",
				reach: "His stamp reaches further.",
				multiply: "Throws two rocks at once.",
			},
		},
	},
	send: {
		cyclops: "Send your cyclops at a foe",
	},
};
