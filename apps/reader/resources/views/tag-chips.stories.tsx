/**
 * Stories of the labels under a kept post and of the mark that adds one: a few, more than a line
 * holds, ones a visitor can only read, and the field open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { flex, justify } from "@sdxc/u/layout";

import { taggingCopy } from "~/app/http/controllers/timeline-entries";
import { STORY_INTL } from "~/app/test/stories";
import { STORY_TAGS } from "~/app/test/story-library";
import TagChips, { AddLabel } from "~/resources/views/tag-chips";

/** What the strip prints. */
const COPY = taggingCopy(STORY_INTL);

/** The reader's labels as a post carries them, each with the address that takes it off. */
const CHIPS = STORY_TAGS.map((tag) => ({
	id: tag.id,
	name: tag.name,
	href: `/tags/${tag.id}`,
	removeAction: `/items/item_route/tags/${tag.id}`,
}));

/** More labels than one line of a phone holds, one of them a sentence. */
const MANY = [
	...CHIPS,
	{ id: "tag_long", name: "Everything about tides worth reading twice before the spring meeting" },
	{ id: "tag_food", name: "Food" },
	{ id: "tag_maps", name: "Maps" },
	{ id: "tag_radio", name: "Radio" },
].map((chip) => ({ ...CHIPS[0], href: "/tags/any", removeAction: "/tags/any", ...chip }));

export default {
	labels: () => <TagChips chips={CHIPS} returnTo="/saved" copy={COPY} />,
	manyLabels: () => <TagChips chips={MANY} returnTo="/saved" copy={COPY} />,
	readOnly: () => (
		<TagChips
			chips={CHIPS.map((chip) => ({ ...chip, removeAction: null }))}
			returnTo="/saved"
			copy={COPY}
		/>
	),
	add: () => (
		<AddLabel applyAction="/items/item_route/tags" returnTo="/saved" optionsId="tags" copy={COPY} />
	),
	addOpen: () => (
		<div data-story-press="button" mix={[flex(), justify("end")]}>
			<AddLabel
				applyAction="/items/item_route/tags"
				returnTo="/saved"
				optionsId="tags"
				copy={COPY}
			/>
		</div>
	),
} satisfies Stories;
