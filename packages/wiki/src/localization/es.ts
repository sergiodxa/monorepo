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
	},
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
