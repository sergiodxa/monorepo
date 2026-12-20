/**
 * The game's Spanish messages, in Rioplatense Spanish with voseo for players in Argentina and
 * Uruguay; every Spanish-speaking browser reads it. Its keys and the values each message reads
 * are checked against the English bundle.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { LocaleMessages } from "@sdxc/i18n";

import type en from "./en";

export default {
	language: {
		label: "Idioma",
		en: "English",
		es: "Español",
	},
	calendar: {
		date: "A{$year} M{$month} D{$day} {$time}",
	},
	toolbar: {
		tools: "Herramientas",
		inspect: "Inspeccionar",
		road: "Calle",
		grade: "Nivelar",
		gradeTitle: "Nivelar un área",
		demolish: "Demoler",
		zone: "Zonificar",
		build: "Construir",
		buildTitle: "{$name}, {$cost}",
		time: "Tiempo",
		pause: "Pausa",
		speed: "Velocidad {$speed}",
		overlays: "Capas",
		zoning: "Zonas",
		electricity: "Electricidad",
		water: "Agua",
		city: "Ciudad",
		save: "Guardar",
		load: "Cargar",
		newCity: "Nueva ciudad",
		map: "Mapa de la ciudad",
	},
	zones: {
		residential: { label: "R", name: "Zona residencial" },
		commercial: { label: "C", name: "Zona comercial" },
		industrial: { label: "I", name: "Zona industrial" },
		mixed: { label: "R+C", name: "Zona de uso mixto" },
		none: { label: "Quitar", name: "Quitar la zonificación" },
	},
	buildings: {
		house: "Casa",
		apartments: "Edificio de departamentos",
		shop: "Almacén",
		offices: "Edificio de oficinas",
		mixedUse: "Edificio de uso mixto",
		workshop: "Taller",
		factory: "Fábrica",
		school: "Escuela",
		clinic: "Centro de salud",
		generator: "Generador diésel",
		solar: "Parque solar",
		waterPump: "Bomba de agua",
		park: "Plaza",
		port: "Puerto",
	},
} satisfies LocaleMessages<typeof en>;
