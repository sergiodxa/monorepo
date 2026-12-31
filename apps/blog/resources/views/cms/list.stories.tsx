/**
 * What every CMS list shares: its empty states by cause, and the delete that asks first, as a quiet
 * row action, as a full button, and with its question open.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Stories } from "@sdxc/stories";

import { LinkButton } from "@sdxc/ui";

import { CMSPane, listUrl, LONG_TITLE } from "~/app/test/stories-cms";
import { DeleteAction, ListEmpty, readListQuery } from "~/resources/views/cms/list";
import routes from "~/routes/web";

const LIST = routes.cms.articles.index.href();

/** The delete of one article. */
const DELETE = {
	id: "article",
	name: "Streaming HTML from a Worker",
	noun: "article",
	action: routes.cms.articles.destroy.href({ id: "streaming" }),
};

export default {
	nothingYet: () => (
		<CMSPane>
			<ListEmpty
				query={readListQuery(listUrl(LIST))}
				noun="articles"
				firstRun
				action={
					<LinkButton href={routes.cms.articles.new.href()} color="brand" size="sm">
						New article
					</LinkButton>
				}
			/>
		</CMSPane>
	),
	nothingMatches: () => (
		<CMSPane>
			<ListEmpty
				query={readListQuery(listUrl(LIST, `?q=${encodeURIComponent(LONG_TITLE)}`))}
				noun="articles"
				firstRun={false}
			/>
		</CMSPane>
	),
	nothingUnderTab: () => (
		<CMSPane>
			<ListEmpty
				query={readListQuery(listUrl(LIST, "?status=scheduled"))}
				noun="articles"
				firstRun={false}
			/>
		</CMSPane>
	),
	delete: () => (
		<CMSPane>
			<div>
				<DeleteAction {...DELETE} />
			</div>
			<div>
				<DeleteAction {...DELETE} id="prominent" prominent />
			</div>
		</CMSPane>
	),
	deleteAsking: () => (
		<CMSPane>
			<div data-story-press="button">
				<DeleteAction
					{...DELETE}
					name={LONG_TITLE}
					consequence="is removed, and its permalink answers that it was deleted."
				/>
			</div>
		</CMSPane>
	),
} satisfies Stories;
