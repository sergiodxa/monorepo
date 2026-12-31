/**
 * The rows a search finds, one of each kind, in the size of the dialog and in the size of the
 * page.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";
import type { Handle } from "remix/component";

import { gap, grid } from "@sdxc/u/layout";
import { m, p } from "@sdxc/u/size";

import { suggestionsModel } from "~/app/test/story-posts";
import { SearchResult } from "~/resources/components/search-result";

/** Every row the stories find, in one size. */
function Rows(handle: Handle<{ size: "sm" | "lg" }>) {
	return () => {
		let model = suggestionsModel("streams", 5);
		return (
			<ul mix={[m(0), p(0), grid(), gap(3)]}>
				{(model.state === "results" ? model.items : []).map((item) => (
					<SearchResult key={item.href} item={item} size={handle.props.size} />
				))}
			</ul>
		);
	};
}

export default {
	small: () => <Rows size="sm" />,
	large: () => <Rows size="lg" />,
} satisfies Stories;
