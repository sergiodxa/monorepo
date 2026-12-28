/**
 * The medieval game: four resources, four ages and three factions that share most of their units and
 * differ in what they are good at.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { PackSource } from "~/app/services/engine/pack";

import { ENTITIES } from "./entities";
import { LOOKS } from "./looks";

/** What is spread over every map. */
const WILD = [
	{ type: "tree", count: 26, groups: 16 },
	{ type: "gold-mine", count: 5, groups: 5 },
	{ type: "stone-mine", count: 4, groups: 4 },
	{ type: "berries", count: 5, groups: 3 },
];

/** Shoals enough for a map with a sea. */
const SHOALS = { type: "fish", count: 3, groups: 8, on: "water" };

/** Dry ground of another color. */
const DIRT = { terrain: "dirt", count: 14, radius: 3, clear: 0 };

/** The pack, plain data from end to end. */
export const MEDIEVAL: PackSource = {
	id: "medieval",
	name: { en: "Age of Banners", es: "La era de los estandartes" },
	about: {
		en: "Villages, knights and castles. Four resources and four ages.",
		es: "Aldeas, caballeros y castillos. Cuatro recursos y cuatro edades.",
	},
	extensions: ["heal", "convert", "exchange", "wonder", "carry", "trade", "deploy", "leader"],
	theme: { accent: "#d9a441", panel: "#2b2018", ink: "#f4e8d0" },
	resources: {
		food: { name: { en: "Food", es: "Comida" }, color: "#d8574a", start: 200 },
		wood: { name: { en: "Wood", es: "Madera" }, color: "#9a6a3a", start: 250 },
		gold: { name: { en: "Gold", es: "Oro" }, color: "#e9c03f", start: 100 },
		stone: { name: { en: "Stone", es: "Piedra" }, color: "#a7a9b0", start: 150 },
	},
	terrains: {
		grass: { open: ["ground"], buildable: true, colors: ["#6f8f3f", "#7d9d49", "#5f7e36"] },
		dirt: { open: ["ground"], buildable: true, colors: ["#a08656", "#ac9364", "#8c7449"] },
		water: {
			open: ["water"],
			buildable: false,
			colors: ["#3d7ea6", "#4a90b8", "#326c91"],
			isLiquid: true,
		},
	},
	map: {
		base: "grass",
		patches: [DIRT, { terrain: "water", count: 4, radius: 4, clear: 14 }],
		near: [
			{ type: "berries", count: 6, distance: 7, groups: 1 },
			{ type: "gold-mine", count: 5, distance: 9, groups: 1 },
			{ type: "stone-mine", count: 4, distance: 10, groups: 1 },
			{ type: "tree", count: 18, distance: 10, groups: 3 },
		],
		wild: [...WILD, { type: "fish", count: 3, groups: 3, on: "water" }],
	},
	maps: {
		lake: {
			name: { en: "Great lake", es: "Gran lago" },
			bodies: [{ terrain: "water", at: "middle", size: 0.22, clear: 11 }],
			patches: [DIRT],
			wild: [...WILD, SHOALS],
		},
		island: {
			name: { en: "Island", es: "Isla" },
			bodies: [{ terrain: "water", at: "rim", size: 0.07, clear: 7 }],
			patches: [DIRT],
			wild: [...WILD, SHOALS],
		},
		plains: { name: { en: "Plains and ponds", es: "Llanura y lagunas" } },
	},
	modes: {
		conquest: { name: { en: "Conquest", es: "Conquista" }, start: [] },
		regicide: {
			name: { en: "Protect the king", es: "Proteger al rey" },
			start: [{ type: "king", count: 1 }],
		},
	},
	rules: { population: 120 },
	start: [
		{ type: "town-center", count: 1 },
		{ type: "villager", count: 5 },
		{ type: "scout", count: 1 },
	],
	entities: ENTITIES,
	technologies: {
		"feudal-age": {
			name: { en: "Feudal Age", es: "Edad feudal" },
			about: {
				en: "Opens archers, cavalry and towers.",
				es: "Abre arqueros, caballería y torres.",
			},
			cost: { food: 400 },
			time: 45,
			requires: ["barracks"],
			effects: [{ on: "#building", path: "health.max", multiply: 1.1 }],
		},
		"castle-age": {
			name: { en: "Castle Age", es: "Edad de los castillos" },
			about: {
				en: "Opens knights, siege and castles.",
				es: "Abre caballeros, asedio y castillos.",
			},
			cost: { food: 650, gold: 200 },
			time: 60,
			requires: ["feudal-age", "smithy"],
			effects: [{ on: "#building", path: "health.max", multiply: 1.15 }],
		},
		"imperial-age": {
			name: { en: "Imperial Age", es: "Edad imperial" },
			about: {
				en: "Opens gunpowder, trebuchets and the best of each soldier.",
				es: "Abre la pólvora, los trabuquetes y lo mejor de cada soldado.",
			},
			cost: { food: 900, gold: 600 },
			time: 75,
			requires: ["castle-age", "university"],
			effects: [{ on: "#building", path: "health.max", multiply: 1.1 }],
		},
		swordsmen: {
			name: { en: "Swordsmen", es: "Espadachines" },
			about: {
				en: "Every militia becomes a swordsman.",
				es: "Cada miliciano pasa a ser espadachín.",
			},
			cost: { food: 100, gold: 40 },
			time: 25,
			requires: ["feudal-age"],
			upgrades: { militia: "swordsman" },
		},
		champions: {
			name: { en: "Champions", es: "Campeones" },
			about: {
				en: "Every swordsman becomes a champion.",
				es: "Cada espadachín pasa a ser campeón.",
			},
			cost: { food: 450, gold: 250 },
			time: 50,
			requires: ["imperial-age"],
			upgrades: { swordsman: "champion" },
		},
		pikemen: {
			name: { en: "Pikemen", es: "Piqueros" },
			about: { en: "Every spearman becomes a pikeman.", es: "Cada lancero pasa a ser piquero." },
			cost: { food: 215, gold: 90 },
			time: 30,
			requires: ["castle-age"],
			upgrades: { spearman: "pikeman" },
		},
		halberdiers: {
			name: { en: "Halberdiers", es: "Alabarderos" },
			about: {
				en: "Every pikeman becomes a halberdier.",
				es: "Cada piquero pasa a ser alabardero.",
			},
			cost: { food: 300, gold: 400 },
			time: 40,
			requires: ["imperial-age"],
			upgrades: { pikeman: "halberdier" },
		},
		crossbowmen: {
			name: { en: "Crossbowmen", es: "Ballesteros" },
			about: {
				en: "Every archer becomes a crossbowman.",
				es: "Cada arquero pasa a ser ballestero.",
			},
			cost: { food: 125, gold: 75 },
			time: 30,
			requires: ["castle-age"],
			upgrades: { archer: "crossbowman" },
		},
		"light-horse": {
			name: { en: "Light cavalry", es: "Caballería ligera" },
			about: {
				en: "Every scout becomes a light rider.",
				es: "Cada explorador pasa a ser jinete ligero.",
			},
			cost: { food: 150, gold: 50 },
			time: 30,
			requires: ["castle-age"],
			upgrades: { scout: "light-cavalry" },
		},
		paladins: {
			name: { en: "Paladins", es: "Paladines" },
			about: { en: "Every knight becomes a paladin.", es: "Cada caballero pasa a ser paladín." },
			cost: { food: 700, gold: 500 },
			time: 70,
			requires: ["imperial-age"],
			upgrades: { knight: "paladin" },
		},
		galleons: {
			name: { en: "Galleons", es: "Galeones" },
			about: { en: "Every galley becomes a galleon.", es: "Cada galera pasa a ser galeón." },
			cost: { food: 230, wood: 200 },
			time: 40,
			requires: ["castle-age"],
			upgrades: { galley: "galleon" },
		},
		loom: {
			name: { en: "Loom", es: "Telar" },
			about: { en: "Villagers resist more.", es: "Los aldeanos resisten más." },
			cost: { gold: 50 },
			time: 14,
			effects: [
				{ on: "villager", path: "health.max", add: 15 },
				{ on: "villager", path: "health.armor.pierce", add: 1 },
			],
		},
		wheelbarrow: {
			name: { en: "Wheelbarrow", es: "Carretilla" },
			about: {
				en: "Villagers carry more, faster.",
				es: "Los aldeanos cargan más y van más rápido.",
			},
			cost: { food: 175, wood: 50 },
			time: 35,
			requires: ["feudal-age"],
			effects: [
				{ on: "villager", path: "gather.carry", add: 5 },
				{ on: "villager", path: "move.speed", multiply: 1.1 },
			],
		},
		"crop-rotation": {
			name: { en: "Crop rotation", es: "Rotación de cultivos" },
			about: { en: "Food comes 20% faster.", es: "La comida llega un 20% más rápido." },
			cost: { food: 75, wood: 75 },
			time: 20,
			effects: [{ on: "villager", path: "gather.rates.food", multiply: 1.2 }],
		},
		"broad-axe": {
			name: { en: "Broad axe", es: "Hacha ancha" },
			about: { en: "Wood comes 20% faster.", es: "La madera llega un 20% más rápido." },
			cost: { food: 100, wood: 50 },
			time: 20,
			effects: [{ on: "villager", path: "gather.rates.wood", multiply: 1.2 }],
		},
		"shaft-mining": {
			name: { en: "Shaft mining", es: "Minería profunda" },
			about: {
				en: "Gold and stone come 20% faster.",
				es: "Oro y piedra llegan un 20% más rápido.",
			},
			cost: { food: 100, wood: 75 },
			time: 20,
			effects: [
				{ on: "villager", path: "gather.rates.gold", multiply: 1.2 },
				{ on: "villager", path: "gather.rates.stone", multiply: 1.2 },
			],
		},
		forging: {
			name: { en: "Forging", es: "Forja" },
			about: { en: "+1 melee damage.", es: "+1 de daño cuerpo a cuerpo." },
			cost: { food: 150 },
			time: 25,
			effects: [
				{ on: "#infantry", path: "attack.damage.melee", add: 1 },
				{ on: "#horseman", path: "attack.damage.melee", add: 1 },
			],
		},
		fletching: {
			name: { en: "Fletching", es: "Emplumado" },
			about: { en: "+1 damage and range for archers.", es: "+1 de daño y alcance a los arqueros." },
			cost: { food: 100, gold: 50 },
			time: 25,
			effects: [
				{ on: "#ranged", path: "attack.damage.pierce", add: 1 },
				{ on: "#ranged", path: "attack.range", add: 1 },
				{ on: "galley", path: "attack.range", add: 1 },
				{ on: "galleon", path: "attack.range", add: 1 },
				{ on: "longboat", path: "attack.range", add: 1 },
				{ on: "tower", path: "attack.range", add: 1 },
				{ on: "keep", path: "attack.range", add: 1 },
			],
		},
		mail: {
			name: { en: "Chain mail", es: "Cota de malla" },
			about: { en: "+1 armor for every soldier.", es: "+1 de armadura para cada soldado." },
			cost: { food: 200, gold: 100 },
			time: 35,
			requires: ["castle-age"],
			effects: [
				{ on: "#soldier", path: "health.armor.melee", add: 1 },
				{ on: "#soldier", path: "health.armor.pierce", add: 1 },
			],
		},
		masonry: {
			name: { en: "Masonry", es: "Mampostería" },
			about: {
				en: "Buildings and walls with 15% more life.",
				es: "Edificios y murallas con 15% más de vida.",
			},
			cost: { food: 175, stone: 150 },
			time: 35,
			effects: [{ on: "#building", path: "health.max", multiply: 1.15 }],
		},
		"arrow-slits": {
			name: { en: "Arrow slits", es: "Saeteras" },
			about: { en: "+2 damage for towers and castles.", es: "+2 de daño a torres y castillos." },
			cost: { food: 200, wood: 200 },
			time: 35,
			effects: [
				{ on: "tower", path: "attack.damage.pierce", add: 2 },
				{ on: "keep", path: "attack.damage.pierce", add: 2 },
				{ on: "castle", path: "attack.damage.pierce", add: 2 },
			],
		},
		counterweights: {
			name: { en: "Counterweights", es: "Contrapesos" },
			about: {
				en: "Siege does 20% more to buildings.",
				es: "El asedio hace 20% más a los edificios.",
			},
			cost: { food: 250, wood: 250 },
			time: 40,
			effects: [{ on: "#siege", path: "attack.bonus.building", multiply: 1.2 }],
		},
	},
	factions: {
		britons: {
			name: { en: "Britons", es: "Britanos" },
			about: {
				en: "Archers with one more tile of range and cheaper ranges. Unique unit: longbowman.",
				es: "Arqueros con una casilla más de alcance y galerías más baratas. Unidad única: arquero de tiro largo.",
			},
			effects: [
				{ on: "archer", path: "attack.range", add: 1 },
				{ on: "crossbowman", path: "attack.range", add: 1 },
				{ on: "range", path: "cost", multiply: 0.7 },
			],
			lacks: ["paladins"],
		},
		franks: {
			name: { en: "Franks", es: "Francos" },
			about: {
				en: "Cavalry with 20% more life, cheap farms and castles. Unique units: axe thrower and longboat.",
				es: "Caballería con 20% más de vida, granjas y castillos baratos. Unidades únicas: lanzador de hachas y drakkar.",
			},
			effects: [
				{ on: "#cavalry", path: "health.max", multiply: 1.2 },
				{ on: "farm", path: "cost", multiply: 0.75 },
				{ on: "castle", path: "cost", multiply: 0.75 },
			],
		},
		mongols: {
			name: { en: "Mongols", es: "Mongoles" },
			about: {
				en: "Everything on a horse is faster, and trains sooner. No monks nor gunpowder. Unique units: steppe rider, camel rider and war elephant.",
				es: "Todo lo que va a caballo es más rápido y se entrena antes. Sin monjes ni pólvora. Unidades únicas: jinete de la estepa, jinete de camello y elefante de guerra.",
			},
			effects: [
				{ on: "#cavalry", path: "move.speed", multiply: 1.12 },
				{ on: "#cavalry", path: "time", multiply: 0.8 },
				{ on: "#siege", path: "move.speed", multiply: 1.3 },
			],
			lacks: ["monk", "monastery", "paladins", "halberdiers", "cannon-galleon"],
		},
	},
	buildPages: [
		{
			name: { en: "Village", es: "Aldea" },
			about: {
				en: "Houses, gathering, trade and learning.",
				es: "Casas, recolección, comercio y estudio.",
			},
			entities: [
				"house",
				"mill",
				"lumber-camp",
				"mining-camp",
				"farm",
				"dock",
				"market",
				"smithy",
				"monastery",
				"university",
				"town-center",
				"wonder",
			],
		},
		{
			name: { en: "War", es: "Guerra" },
			about: { en: "Soldiers, towers and walls.", es: "Soldados, torres y murallas." },
			entities: [
				"barracks",
				"range",
				"stable",
				"workshop",
				"castle",
				"outpost",
				"tower",
				"keep",
				"palisade",
				"palisade-gate",
				"wall",
				"gate",
			],
		},
	],
	computer: {
		worker: "villager",
		house: "house",
		gather: { food: 6, wood: 5, gold: 3, stone: 1 },
		plan: [
			{ make: "villager", count: 9 },
			{ make: "lumber-camp", count: 1 },
			{ make: "villager", count: 13 },
			{ make: "mill", count: 1 },
			{ make: "barracks", count: 1 },
			{ make: "farm", count: 3 },
			{ make: "villager", count: 17 },
			{ make: "spearman", count: 2 },
			{ research: "feudal-age" },
			{ make: "farm", count: 5 },
			{ make: "villager", count: 22 },
			{ make: "dock", count: 1 },
			{ make: "fishing-ship", count: 3 },
			{ make: "range", count: 1 },
			{ make: "archer", count: 4 },
			{ make: "smithy", count: 1 },
			{ make: "stable", count: 1 },
			{ make: "farm", count: 7 },
			{ make: "villager", count: 28 },
			{ research: "fletching" },
			{ research: "castle-age" },
			{ make: "market", count: 1 },
			{ make: "tower", count: 1 },
			{ make: "workshop", count: 1 },
			{ make: "villager", count: 34 },
			{ research: "forging" },
			{ make: "university", count: 1 },
			{ research: "masonry" },
			{ army: 16 },
			{ research: "swordsmen" },
			{ research: "crossbowmen" },
			{ research: "pikemen" },
			{ army: 24 },
			{ research: "imperial-age" },
			{ make: "castle", count: 1 },
			{ army: 28 },
			{ research: "champions" },
			{ research: "paladins" },
		],
		army: {
			militia: 3,
			spearman: 2,
			archer: 3,
			skirmisher: 1,
			knight: 3,
			ram: 1,
			mangonel: 1,
			scorpion: 1,
			trebuchet: 1,
			"bombard-cannon": 1,
			galley: 1,
			"camel-rider": 1,
			"war-elephant": 1,
			"hand-cannoneer": 1,
			longbowman: 4,
			"axe-thrower": 4,
			"horse-archer": 5,
		},
		wave: { first: 8, grow: 6, after: 240 },
	},
	looks: LOOKS,
	shots: {
		arrow: { shape: "dart", color: "#f1e6cc", size: 0.4, arc: 0.12 },
		javelin: { shape: "dart", color: "#c89b62", size: 0.55, arc: 0.12 },
		axe: { shape: "spin", color: "#d5dbe1", size: 0.26, arc: 0.12 },
		bolt: { shape: "dart", color: "#b98a52", size: 0.75, arc: 0.03 },
		bullet: { shape: "dart", color: "#e8e2d2", size: 0.16, arc: 0 },
		cannonball: { shape: "ball", color: "#2c2d33", size: 0.12, arc: 0.12 },
		boulder: { shape: "ball", color: "#7d8087", size: 0.2, arc: 0.45 },
		flame: { shape: "ball", color: "#ff9b3d", size: 0.17, arc: 0.02 },
		stone: { shape: "ball", color: "#8d9096", size: 0.16, arc: 0.4 },
	},
	terms: {
		melee: { en: "melee", es: "cuerpo a cuerpo" },
		pierce: { en: "pierce", es: "perforante" },
	},
};
