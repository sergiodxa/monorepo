/**
 * The texts of the lair of the dragons in Rioplatense Spanish: its name, what is said of it, what its vents are called when they
 * wound, and its monsters.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { StyleTexts } from "../texts";

export default {
	name: "Guarida de los dragones",
	note: "Hay algo dormido bajo el piso. Mirá las grietas antes de cruzar.",
	wound: "las grietas de la guarida",
	attacks: {
		"red-breath": "Aliento de fuego",
		"red-tail": "Coletazo",
		"red-landing": "Caída en picada",
		"red-puff": "Llamita",
		"red-nip": "Mordisquito",
		"blue-breath": "Chorro de agua",
		"blue-tail": "Coletazo",
		"blue-landing": "Caída en picada",
		"blue-puff": "Chorrito",
		"blue-nip": "Mordisquito",
		"white-breath": "Viento helado",
		"white-tail": "Coletazo",
		"white-landing": "Caída en picada",
		"white-puff": "Soplido frío",
		"white-nip": "Mordisquito",
		"black-breath": "Nube de sombra",
		"black-tail": "Coletazo",
		"black-landing": "Caída en picada",
		"black-puff": "Nubecita",
		"black-nip": "Mordisquito",
		"green-breath": "Nube de esporas",
		"green-tail": "Coletazo",
		"green-landing": "Caída en picada",
		"green-puff": "Esporas",
		"green-nip": "Mordisquito",
		"wyvern-pass": "Pasada",
		"wyvern-sting": "Aguijón",
		"manticore-volley": "Espina",
		"manticore-fan": "Tres espinas",
		"manticore-storm": "Lluvia de espinas",
		"manticore-paw": "Zarpazo",
		"chimera-pounce": "León",
		"chimera-flame": "Cabra",
		"chimera-spit": "Serpiente",
		"sphinx-riddle": "Acertijo",
		"sphinx-paw": "Zarpazo",
	},
	species: {
		"red-whelp": { one: "cría de dragón rojo", many: "crías de dragón rojo", gender: "f" },
		"blue-whelp": { one: "cría de dragón azul", many: "crías de dragón azul", gender: "f" },
		"white-whelp": { one: "cría de dragón blanco", many: "crías de dragón blanco", gender: "f" },
		"black-whelp": { one: "cría de dragón negro", many: "crías de dragón negro", gender: "f" },
		"green-whelp": { one: "cría de dragón verde", many: "crías de dragón verde", gender: "f" },
		wyvern: { one: "guiverno", many: "guivernos", gender: "m" },
		manticore: { one: "mantícora", many: "mantícoras", gender: "f" },
		chimera: { one: "quimera", many: "quimeras", gender: "f" },
		sphinx: { one: "esfinge", many: "esfinges", gender: "f" },
		"red-dragon": { one: "dragón rojo", many: "dragones rojos", gender: "m" },
		"blue-dragon": { one: "dragón azul", many: "dragones azules", gender: "m" },
		"white-dragon": { one: "dragón blanco", many: "dragones blancos", gender: "m" },
		"black-dragon": { one: "dragón negro", many: "dragones negros", gender: "m" },
		"green-dragon": { one: "dragón verde", many: "dragones verdes", gender: "m" },
	},
} satisfies StyleTexts<"dragons">;
