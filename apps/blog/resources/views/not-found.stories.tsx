/**
 * The page a missing address answers with: the site's own 404, and the one a story words.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { NotFoundView } from "~/resources/views/not-found";

export default {
	missingPage: () =>
		renderPage(NotFoundView, {
			title: "Not Found",
			description: "The page you are looking for does not exist.",
			emoji: "🔎",
		}),
	storyNotPublished: () =>
		renderPage(NotFoundView, {
			title: "Story not found",
			description: "This story or chapter is not published, or the link is wrong.",
			emoji: "📖",
		}),
} satisfies Stories;
