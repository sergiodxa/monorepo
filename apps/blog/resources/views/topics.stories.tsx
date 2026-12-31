/**
 * The index of topics: with none, and with a few whose descriptions are missing or run long.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { renderPage } from "~/app/test/stories";
import { TopicsView } from "~/resources/views/topics";

export default {
	someTopics: () =>
		renderPage(TopicsView, {
			topics: [
				{ href: "/articles", title: "Articles", summary: "Opinions and lessons, written long." },
				{ href: "/topics/authentication", title: "Authentication", summary: "" },
				{
					href: "/topics/web-platform",
					title: "Everything the Web Platform gives an application without a framework",
					summary:
						"Forms, dialogs, popovers, streams and caches: what a browser already does, how far it goes, and the few places where a library still earns its download.",
				},
			],
		}),
	empty: () => renderPage(TopicsView, { topics: [] }),
} satisfies Stories;
