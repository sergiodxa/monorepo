/**
 * Stories for the documentation's search form, empty and with a question in it.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { STORY_T, PublicPart } from "~/app/test/stories-public";
import DocsSearchForm from "~/resources/components/docs-search-form";

const LABELS = {
	label: STORY_T("docs.search.label"),
	placeholder: STORY_T("docs.search.placeholder"),
	submit: STORY_T("docs.search.submit"),
};

export default {
	Empty: () => (
		<PublicPart>
			<DocsSearchForm {...LABELS} />
		</PublicPart>
	),
	"With a question": () => (
		<PublicPart>
			<DocsSearchForm {...LABELS} query="monitor down but site works" />
		</PublicPart>
	),
} satisfies Stories;
