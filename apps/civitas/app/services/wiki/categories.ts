/**
 * The page of each category, which names it in the reader's language and says what it holds. The wiki adds
 * the list of its pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "@sdxc/wiki";

import { LANGUAGES } from "~/resources/components/game/language";

import type { CategoryId } from "./families";

import { CATEGORIES } from "./families";
import { WRITING } from "./words";

/** The page of every category in every language of the game. */
export function categoryPages(): Page[] {
	return LANGUAGES.flatMap((language) =>
		(Object.keys(CATEGORIES) as CategoryId[]).map((id) => {
			let { about, title } = WRITING[language].wiki.categories[id];
			return {
				slug: `-/category/${CATEGORIES[id]}`,
				language,
				title,
				body: about,
				categories: [],
				aliases: [],
				spoiler: false,
			};
		}),
	);
}
