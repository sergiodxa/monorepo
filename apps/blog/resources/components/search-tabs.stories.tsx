/**
 * The tabs that narrow a search to one kind of post, with every kind open and with one of them.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import type { Kind } from "~/app/models/kinds";

import { suggestionsModel } from "~/app/test/story-posts";
import { SearchTabs } from "~/resources/components/search-tabs";

/** The tabs of a search, with the tab of `kind` open. */
function tabs(kind: Kind | null = null) {
	let model = suggestionsModel("streams", 5, kind);
	return model.state === "results" ? model.tabs : [];
}

export default {
	everyKind: () => <SearchTabs tabs={tabs()} />,
	oneKind: () => <SearchTabs tabs={tabs("tutorial")} />,
} satisfies Stories;
