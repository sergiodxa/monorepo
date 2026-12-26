/**
 * The texts of necromancy in English: its name, its spells with the effect each one gains, and how to send
 * whoever it calls.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	name: "Necromancy",
	spells: {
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
		"raise-fallen": {
			name: "Raise the Fallen",
			about:
				"Raises the last foe you beat to fight for you, with its own attacks. Bosses never rise.",
			effects: {
				endure: "Takes more hits.",
				poison: "Its hits poison.",
				explode: "Explodes when it falls.",
				stun: "Its hits stun now and then.",
			},
		},
	},
	send: {
		warrior: "Send your warrior at a foe",
		archer: "Send your archer at a foe",
		mage: "Send your mage at a foe",
		raised: "Send who you raised at a foe",
	},
};
