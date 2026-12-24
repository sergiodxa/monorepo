/**
 * Spanish for the wiki's interface.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WikiLocalization } from "./define.js";

import { localization } from "./define.js";

/** The wiki's interface in Spanish. */
export const es: WikiLocalization = localization("es", {
	page: {
		see: "Otros usos:",
		contents: "Contenido",
		menu: "Menú principal",
		previous: "Anterior: {$title}",
		next: "Siguiente: {$title}",
		languages: "Idiomas",
		untranslated: "Esta página todavía no está disponible en {$language}.",
		updated: "Última actualización: {$date}",
		categories: "Categorías",
		linksHere: "Lo que enlaza aquí",
		license: "El texto está disponible bajo {$license}.",
	},
	search: {
		label: "Buscar en la wiki",
		submit: "Buscar",
		results: "Resultados de “{$query}”",
		empty: "Nada coincide con “{$query}”.",
		prompt: "Escribí lo que estás buscando.",
	},
	list: {
		index: "Todas las páginas",
		random: "Página al azar",
		linksTo: "Páginas que enlazan a {$title}",
		noLinks: "Ninguna página enlaza a {$title} todavía.",
		emptyCategory: "Esta categoría todavía no tiene páginas.",
		pages: "Páginas",
		more: "Más páginas",
		untranslated: "Todavía no está disponible en {$language}",
	},
	reading: {
		label: "Opciones de lectura",
		theme: "Colores",
		system: "Los del dispositivo",
		light: "Claro",
		dark: "Oscuro",
		width: "Ancho",
		standard: "Normal",
		wide: "Amplio",
	},
	sortable: { sort: "Ordenar por {$column}" },
	map: { label: "Mapa" },
	link: { missing: "Esta página todavía no existe" },
	gallery: { close: "Cerrar", previous: "Imagen anterior", next: "Imagen siguiente" },
	notice: { note: "Nota", tip: "Consejo", warning: "Advertencia", danger: "Peligro" },
	infobox: { images: "Imágenes" },
	spoiler: {
		label: "Spoiler",
		reveal: "Mostrar spoiler",
		revealAll: "Mostrar todos los spoilers",
		hideAll: "Ocultar todos los spoilers",
	},
	missing: {
		title: "Página no encontrada",
		text: "Esta wiki no tiene ninguna página en esta dirección.",
		elsewhere: "Leerla en otro idioma:",
		home: "Ir a la página de inicio",
	},
});
