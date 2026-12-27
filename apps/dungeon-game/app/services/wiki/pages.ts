/**
 * Every page of the wiki: those joined with the engine's numbers, and those written whole. It bundles the
 * texts, so it is imported by the first request that reads a page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Page } from "@sdxc/wiki";

import { unwrap } from "@sdxc/result";
import { parsePage } from "@sdxc/wiki";

import { LANGUAGES } from "~/app/services/play/language";

import { articlePages } from "./articles";
import { categoryPages } from "./categories";
import { enemyPages } from "./enemies";
import { filled } from "./placeholders";
import { placePages } from "./places";
import { stylePages, styleSlugOf } from "./styles";
import { textOf } from "./texts";

/** Every page in every language of the game. */
export function wikiPages(): Page[] {
	return [
		...LANGUAGES.map((language) =>
			unwrap(parsePage(textOf("home", language), { slug: "home", language })),
		),
		...articlePages(),
		...placePages((place, language) => filled(textOf(`places/${place}`, language), language)),
		...stylePages((id, language) => textOf(styleSlugOf(id), language)),
		...enemyPages((species, language) => textOf(`enemies/${species}`, language)),
		...categoryPages(),
	];
}
