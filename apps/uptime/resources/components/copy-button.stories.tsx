/**
 * The button that copies a value: with its own words and with the page's.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import StoryIntl from "~/app/test/story-intl";
import CopyButton from "~/resources/components/copy-button";

export default {
	usual: () => (
		<StoryIntl>
			<CopyButton value="sample" />
		</StoryIntl>
	),
	named: () => (
		<StoryIntl>
			<CopyButton value="sample" label="Copy the ping address" />
		</StoryIntl>
	),
} satisfies Stories;
