/**
 * The related tutorials under a tutorial: a full row, and a single one with a long title.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { PostRelatedView } from "~/resources/views/post-related";

const LONG = {
	href: "/tutorials/long",
	label: "Cache a response at the edge, serve it stale while it refreshes, and purge it in time",
	reason: "Also about Cloudflare Workers, caching and HTTP",
};

/** The section listing `items`. */
function related(items: Array<PostRelatedView.Item>) {
	return PostRelatedView()({ model: { items } });
}

export default {
	three: () =>
		related([
			{ href: "/tutorials/a", label: "Keep a form's answers", reason: "Also about Remix" },
			LONG,
			{ href: "/tutorials/b", label: "Send an email", reason: "Also about forms" },
		]),
	one: () => related([LONG]),
} satisfies Stories;
