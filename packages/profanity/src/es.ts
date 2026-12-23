/**
 * The Spanish word list, covering Spain and Latin America. It leaves out words that are rude in one
 * country and ordinary in another (`coger`, `concha`, `boludo`), so ordinary writing passes untouched.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { WordList } from "./filter.js";

/** Spanish swear words, slurs and phrases that tell someone to hurt themselves. */
export const SPANISH: WordList = {
	swears: [
		"cabrón",
		"cabrona",
		"cabrones",
		"carajo",
		"chinga tu madre",
		"chingada",
		"chingado",
		"chingar",
		"concha de tu madre",
		"coño",
		"coños",
		"culero",
		"culeros",
		"gilipollas",
		"hija de puta",
		"hijo de puta",
		"hijoputa",
		"hijos de puta",
		"joder",
		"jódete",
		"jodida",
		"jodido",
		"malparida",
		"malparido",
		"mamahuevo",
		"mierda",
		"mierdas",
		"pelotuda",
		"pelotudas",
		"pelotudo",
		"pelotudos",
		"pendeja",
		"pendejas",
		"pendejo",
		"pendejos",
		"puta",
		"putada",
		"putas",
		"puto",
		"putos",
		"verga",
	],
	abuse: [
		"marica",
		"maricas",
		"maricón",
		"maricones",
		"mátate",
		"negra de mierda",
		"negro de mierda",
		"ojalá te mueras",
		"sudaca",
		"sudacas",
		"suicídate",
		"travelo",
		"travelos",
	],
};
