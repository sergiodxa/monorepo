/**
 * The names of everything the character can own in English, with its materials, ranks and properties.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** How the material and the kind of a piece make its name. */
	made: "{$material} {$kind}",
	grimoire: "Grimoire: {$spell}",
	stack: "{$name} x{$count}",
	/** The kinds of piece, as they go in a name. */
	kinds: {
		dagger: "dagger",
		"short-sword": "short sword",
		"long-sword": "long sword",
		"heavy-sword": "heavy sword",
		hammer: "hammer",
		spear: "spear",
		bow: "bow",
		cestus: "cestus",
		staff: "staff",
		shield: "shield",
		head: "headband",
		body: "armor",
		feet: "boots",
		ring: "Ring",
		amulet: "Amulet",
	},
	/** The materials as they go inside the name of a piece, and by themselves in `stuffs`. */
	materials: {
		wood: "Wooden",
		leather: "Leather",
		iron: "Iron",
		steel: "Steel",
		orichalcum: "Orichalcum",
	},
	stuffs: {
		wood: "Wood",
		leather: "Leather",
		iron: "Iron",
		steel: "Steel",
		orichalcum: "Orichalcum",
	},
	rarities: {
		common: "Common",
		uncommon: "Uncommon",
		rare: "Rare",
		epic: "Epic",
		legendary: "Legendary",
		mythic: "Mythic",
	},
	parts: {
		wing: "Wings",
		bone: "Bones",
		fang: "Fangs",
		hide: "Hides",
		ear: "Ears",
	},
	effects: {
		burn: "Fire",
		explode: "Explosion",
		poison: "Poison",
		slow: "Slowness",
		stun: "Stun",
		push: "Push",
		pierce: "Piercing",
		bounce: "Rebound",
		multiply: "Extra arrow",
		chase: "Homing",
		area: "Lingering",
		stamina: "Stamina",
		mana: "Mana",
	},
	about: {
		burn: "Sets foes on fire.",
		explode: "Each hit also reaches those around.",
		poison: "Poisons foes.",
		slow: "Makes foes slower.",
		stun: "Leaves foes unable to move for a moment.",
		push: "Pushes foes further.",
		pierce: "Goes through part of their armor.",
		bounce: "Arrows bounce off walls.",
		multiply: "Shoots one more arrow.",
		chase: "Arrows turn towards foes.",
		area: "Leaves something behind on the floor.",
		stamina: "Each hit gives you stamina.",
		mana: "Each hit gives you mana.",
	},
	uniques: {
		gram: "Gram",
		fenrir: "Fenrir's fang",
		svalinn: "Svalinn",
		tarnhelm: "Tarnhelm",
		mjolnir: "Mjolnir",
		gungnir: "Gungnir",
		aegis: "Aegis",
		talaria: "Talaria",
	},
};
