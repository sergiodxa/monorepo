/**
 * A story's cast in the CMS: the list with a profile to review and with none, and one character's
 * form, new from the import, reviewed with a picture, and refused.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { CAST, PORTRAIT, STORY } from "~/app/test/stories-cms";
import { CMSCharactersView, CMSCharacterView } from "~/resources/views/cms/characters";

const REVIEWED = CAST.filter((character) => character.reviewed_at !== null);

export default {
	oneToReview: () => renderPage(CMSCharactersView, { story: STORY, characters: CAST }),
	allReviewed: () => renderPage(CMSCharactersView, { story: STORY, characters: REVIEWED }),
	nobodyYet: () => renderPage(CMSCharactersView, { story: STORY, characters: [] }),
	toReview: () =>
		renderPage(CMSCharacterView, { story: STORY, character: CAST[1]!, image: null, error: null }),
	reviewed: () =>
		renderPage(CMSCharacterView, {
			story: STORY,
			character: CAST[0]!,
			image: PORTRAIT,
			error: null,
		}),
	refused: () =>
		renderPage(CMSCharacterView, {
			story: STORY,
			character: CAST[0]!,
			image: null,
			error: "Choose a JPEG, PNG or WebP image.",
		}),
} satisfies Stories;
