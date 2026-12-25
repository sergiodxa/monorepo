/**
 * The names of everything the character can own in Rioplatense Spanish, with the same keys as the English
 * bundle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

export default {
	/** How the material and the kind of a piece make its name. */
	made: "{$kind} de {$material}",
	grimoire: "Grimorio: {$spell}",
	stack: "{$name} x{$count}",
	/** The kinds of piece, as they go in a name. */
	kinds: {
		dagger: "Daga",
		"short-sword": "Espada corta",
		"long-sword": "Espada larga",
		"heavy-sword": "Mandoble",
		hammer: "Martillo",
		spear: "Lanza",
		bow: "Arco",
		cestus: "Cesto",
		staff: "Báculo",
		scepter: "Cetro",
		book: "Libro",
		orb: "Orbe",
		skull: "Calavera",
		shield: "Escudo",
		head: "Vincha",
		body: "Armadura",
		feet: "Botas",
		ring: "Anillo",
		amulet: "Amuleto",
	},
	/** The materials as they go inside the name of a piece, and by themselves in `stuffs`. */
	materials: {
		wood: "madera",
		leather: "cuero",
		iron: "hierro",
		steel: "acero",
		orichalcum: "oricalco",
	},
	stuffs: {
		wood: "Madera",
		leather: "Cuero",
		iron: "Hierro",
		steel: "Acero",
		orichalcum: "Oricalco",
	},
	rarities: {
		common: "Común",
		uncommon: "Poco común",
		rare: "Raro",
		epic: "Épico",
		legendary: "Legendario",
		mythic: "Mítico",
	},
	parts: {
		wing: "Alas",
		bone: "Huesos",
		fang: "Colmillos",
		hide: "Pieles",
		ear: "Orejas",
	},
	effects: {
		burn: "Fuego",
		explode: "Explosión",
		poison: "Veneno",
		slow: "Lentitud",
		stun: "Aturdimiento",
		push: "Empuje",
		pierce: "Perforación",
		bounce: "Rebote",
		multiply: "Flecha extra",
		chase: "Persecución",
		area: "Permanencia",
		stamina: "Energía",
		mana: "Maná",
	},
	/** What the effects of a piece go with, before their names. */
	rules: {
		spells: "En cada hechizo: {$effects}.",
		own: "En sus propios golpes: {$effects}.",
		answers: "A quien te pega de cerca: {$effects}.",
		all: "En cada ataque: {$effects}.",
	},
	/** The same in a whole sentence, for the sheet of the item. */
	goes: {
		spells: "Sus efectos van con cada hechizo, una vez por cada enemigo que alcanza.",
		half: "Sus efectos van con cada hechizo a la mitad de su fuerza, una vez por cada enemigo que alcanza.",
		own: "Sus efectos van solo con sus propios golpes.",
		answers: "Sus efectos le responden a quien te pega de cerca.",
		all: "Sus efectos van con cada ataque, con un arma o con un hechizo.",
	},
	about: {
		burn: "Prende fuego a los enemigos.",
		explode: "Alcanza también a los de al lado.",
		poison: "Envenena a los enemigos.",
		slow: "Hace más lentos a los enemigos.",
		stun: "Deja quietos a los enemigos por un momento.",
		push: "Empuja más lejos a los enemigos.",
		pierce: "Atraviesa parte de la armadura.",
		bounce: "Las flechas rebotan en las paredes.",
		multiply: "Dispara una flecha más.",
		chase: "Las flechas doblan hacia los enemigos.",
		area: "Deja algo en el piso.",
		stamina: "Te da energía.",
		mana: "Te da maná.",
	},
	uniques: {
		gram: "Gram",
		fenrir: "Colmillo de Fenrir",
		svalinn: "Svalinn",
		tarnhelm: "Tarnhelm",
		mjolnir: "Mjolnir",
		gungnir: "Gungnir",
		aegis: "Égida",
		talaria: "Talaria",
		asterion: "Cuernos de Asterión",
		mantle: "Manto de Aracne",
		lerna: "Báculo de Lerna",
		nail: "Clavo de Talos",
		gleipnir: "Gleipnir",
	},
};
