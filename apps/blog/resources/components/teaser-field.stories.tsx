/**
 * The teaser for X with its count: blank, with room left, over the limit, refused by a save, and
 * under a title that leaves it no room.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { Input, Label } from "@sdxc/ui";

import { CMSPane } from "~/app/test/stories-cms";
import { TeaserField } from "~/resources/components/teaser-field";

/** The teaser under the title it shares the budget with. */
function field(teaser: string, { title = "Streaming HTML from a Worker", error = "" } = {}) {
	return (
		<CMSPane>
			<Label htmlFor="title">Title</Label>
			<Input id="title" defaultValue={title} />
			<Label htmlFor="teaser">Teaser for X</Label>
			<TeaserField
				id="teaser"
				titleId="title"
				kind="article"
				title={title}
				teaser={teaser}
				error={error}
			/>
		</CMSPane>
	);
}

/** A sentence that passes X's limit when repeated. */
const SENTENCE = "Your page can paint before your data is ready. ";

export default {
	blank: () => field(""),
	roomLeft: () => field(SENTENCE.trim()),
	overLimit: () => field(SENTENCE.repeat(6).trim()),
	refused: () =>
		field(SENTENCE.repeat(6).trim(), {
			error: "The teaser is 57 characters too long to share on X",
		}),
	titleTooLong: () => field("", { title: "A title that never stops ".repeat(12).trim() }),
} satisfies Stories;
