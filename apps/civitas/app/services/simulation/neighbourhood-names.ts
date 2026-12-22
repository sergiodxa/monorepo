/**
 * Invented Rioplatense neighbourhood names: villas named after a family, barrios after a saint or
 * a hope, plural trees and birds, and place-led names for land by the water or a highway. The
 * lists leave out the barrios of Buenos Aires, so a city's names read as its own.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Random } from "@sdxc/random";

/** What an area touched when it was named, which a place-led name refers to. */
export type NeighbourhoodFeature = "water" | "highway";

const FAMILIES: ReadonlyArray<string> = [
	"Arrieta",
	"Larrañaga",
	"Olavide",
	"Iturbe",
	"Bazterrica",
	"Goyena",
	"Saldías",
	"Echevarne",
	"Olaciregui",
	"Garmendia",
	"Insaurralde",
	"Lacroze",
	"Ugarteche",
	"Mendiondo",
	"Aranguren",
	"Zubizarreta",
	"Elortondo",
	"Berisso",
	"Castells",
	"Ferrando",
	"Quiroga",
	"Sansinena",
	"Montenegro",
	"Albarellos",
];

const DEVOTIONS: ReadonlyArray<string> = [
	"San Ceferino",
	"Santa Brígida",
	"San Expedito",
	"Santa Clotilde",
	"San Cayetano",
	"Santa Rosalía",
	"La Esperanza",
	"La Concordia",
	"El Progreso",
	"La Unión",
	"El Porvenir",
	"La Providencia",
];

const TREES: ReadonlyArray<string> = [
	"Los Tilos",
	"Las Acacias",
	"Los Paraísos",
	"Las Casuarinas",
	"Los Talas",
	"Las Magnolias",
	"Los Jacarandás",
	"Los Fresnos",
	"Las Glicinas",
	"Los Álamos",
	"Los Ceibos",
	"Las Tipas",
	"Los Aromos",
	"Los Sauces",
];

const BIRDS: ReadonlyArray<string> = [
	"Las Calandrias",
	"Los Horneros",
	"Las Golondrinas",
	"Los Zorzales",
	"Los Benteveos",
	"Las Torcazas",
];

/** Patterns with no place in them, each a function of one draw stream. */
const GENERAL: ReadonlyArray<(random: Random) => string> = [
	(random) => `Villa ${random.pick(FAMILIES)}`,
	(random) => `Barrio ${random.pick(DEVOTIONS)}`,
	(random) => random.pick(TREES),
	(random) => `Parque ${random.pick(TREES)}`,
	(random) => random.pick(BIRDS),
	(random) => `Villa ${random.pick(TREES)}`,
];

/** Patterns that name the feature an area touches. */
const PLACE_LED: Readonly<Record<NeighbourhoodFeature, ReadonlyArray<(random: Random) => string>>> =
	{
		water: [
			(random) => `Ribera de ${random.pick(FAMILIES)}`,
			(random) => `Bajo ${random.pick(FAMILIES)}`,
			(random) => `Costanera ${random.pick(FAMILIES)}`,
			(random) => `Rincón de ${random.pick(FAMILIES)}`,
			(random) => random.pick(["Los Juncos", "Las Toscas", "El Remanso", "Los Camalotes"]),
		],
		highway: [
			(random) => `Empalme ${random.pick(FAMILIES)}`,
			(random) => `Cruce ${random.pick(FAMILIES)}`,
			(random) => `Kilómetro ${random.int(12, 64)}`,
			(random) => `Paso ${random.pick(FAMILIES)}`,
			(random) => random.pick(["La Posta", "El Mojón", "La Tranquera"]),
		],
	};

/**
 * Barrios of the city of Buenos Aires, which a drawn name never takes, so a player's city
 * keeps names of its own.
 */
export const RESERVED_NAMES: ReadonlySet<string> = new Set([
	"Agronomía",
	"Almagro",
	"Balvanera",
	"Barracas",
	"Belgrano",
	"Boedo",
	"Caballito",
	"Chacarita",
	"Coghlan",
	"Colegiales",
	"Constitución",
	"Flores",
	"Floresta",
	"La Boca",
	"La Paternal",
	"Liniers",
	"Mataderos",
	"Monte Castro",
	"Monserrat",
	"Nueva Pompeya",
	"Núñez",
	"Palermo",
	"Parque Avellaneda",
	"Parque Chacabuco",
	"Parque Chas",
	"Parque Patricios",
	"Puerto Madero",
	"Recoleta",
	"Retiro",
	"Saavedra",
	"San Cristóbal",
	"San Nicolás",
	"San Telmo",
	"Vélez Sarsfield",
	"Versalles",
	"Villa Crespo",
	"Villa del Parque",
	"Villa Devoto",
	"Villa General Mitre",
	"Villa Lugano",
	"Villa Luro",
	"Villa Ortúzar",
	"Villa Pueyrredón",
	"Villa Real",
	"Villa Riachuelo",
	"Villa Santa Rita",
	"Villa Soldati",
	"Villa Urquiza",
]);

/** Draws before a clashing name takes a numeral instead. */
const ATTEMPTS = 24;

/**
 * A name no neighbourhood in `taken` holds (compared without case), led by `feature` more often
 * than not. After repeated clashes the last draw takes the next free numeral ("Los Tilos II"), so
 * a city of any size gets unique names.
 */
export function drawNeighbourhoodName(
	random: Random,
	feature: NeighbourhoodFeature | null,
	taken: ReadonlySet<string>,
): string {
	let name = "";
	for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
		let patterns = feature !== null && random.bool(0.6) ? PLACE_LED[feature] : GENERAL;
		name = random.pick(patterns)(random);
		if (isFree(name, taken)) return name;
	}
	let numeral = 2;
	while (!isFree(`${name} ${roman(numeral)}`, taken)) numeral++;
	return `${name} ${roman(numeral)}`;
}

/** Whether `name` is unused in `taken` and is no real barrio. */
function isFree(name: string, taken: ReadonlySet<string>): boolean {
	return !RESERVED_NAMES.has(name) && !taken.has(name.toLocaleLowerCase("es"));
}

/** `count` in Roman numerals, as a second Los Tilos would be written. */
function roman(count: number): string {
	let numerals: Array<[number, string]> = [
		[10, "X"],
		[9, "IX"],
		[5, "V"],
		[4, "IV"],
		[1, "I"],
	];
	let left = count;
	let text = "";
	for (let [value, symbol] of numerals) {
		while (left >= value) {
			text += symbol;
			left -= value;
		}
	}
	return text;
}
