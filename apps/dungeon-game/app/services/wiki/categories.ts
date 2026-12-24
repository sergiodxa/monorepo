/**
 * The page of each category, which names it in the reader's language and says what it holds. The wiki adds
 * the list of its pages.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "@sdxc/wiki";

import { LANGUAGES } from "~/app/services/play/language";

import type { CategoryId } from "./families";

import { CATEGORIES } from "./families";
import { WORDS } from "./words";

/** The address of a category's page, the same in every language. */
export function categorySlugOf(id: CategoryId): string {
	return `-/category/${CATEGORIES[id]}`;
}

/** The page of every category in every language of the game. */
export function categoryPages(): Page[] {
	return LANGUAGES.flatMap((language) =>
		(Object.keys(CATEGORIES) as CategoryId[]).map((id) => {
			let { about, title } = WORDS[language].wiki.categories[id];
			return {
				slug: categorySlugOf(id),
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
