/**
 * The CMS comment moderation queue: tabs for the pending, published, hidden and spam comments
 * with their counts, and per comment its commenter, where it was left, the paragraph it quotes,
 * why it was held, and the decisions a moderator can take.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { lineClamp, nowrap, overflowWrap, text, truncate, weight } from "@sdxc/u/typography";
import { Badge, Button } from "@sdxc/ui";
import { setParamHref } from "@sdxc/ui/app";
import { Empty } from "@sdxc/ui/app/empty";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { Table } from "@sdxc/ui/app/table";
import { HeadingScope } from "@sdxc/ui/heading-scope";

import { CmsFilterBar, CmsPagination } from "~/resources/components/cms-list-bars";
import { CMSLayout } from "~/resources/layouts/cms";
import { DateCell } from "~/resources/views/cms/cells";
import {
	ListEmpty,
	ListKeys,
	matchesSearch,
	pageOf,
	readListQuery,
	sortRows,
} from "~/resources/views/cms/list";
import routes from "~/routes/web";

/** Types used by the moderation page. */
export namespace CMSCommentsView {
	/** A queue a moderator can look at. */
	export type Status = "pending" | "published" | "hidden" | "spam";

	/** How many comments each queue holds. */
	export type Counts = Record<Status, number>;

	/** One comment as the moderation list shows it. */
	export interface Item {
		id: string;
		/** The commenter's name and username, as their comments show them. */
		author: string;
		body: string;
		/** The paragraph it was left on, as it read then. */
		quote: string | null;
		/** The story, and the chapter when it is on one. */
		where: string;
		/** The reading page, at the paragraph when it is on one. */
		href: string;
		/** Why moderation held it, such as `contact` or `new-commenter`. */
		reason: string | null;
		reply: boolean;
		createdAt: string;
		/** Where a decision form posts. */
		action: string;
		/** Where the delete form posts. */
		deleteAction: string;
	}

	/** Data required to render one queue. */
	export interface Model {
		status: Status;
		counts: Counts;
		/** The page's address, which carries the list's tab, search, sort and page. */
		url: URL;
		items: Array<Item>;
	}
}

/** The filter bar's id, whose search field `/` focuses. */
const FILTER_ID = "comments-filters";

/** The queue tabs, in the order a moderator works through them. */
const QUEUES: Array<{ status: CMSCommentsView.Status; label: string }> = [
	{ status: "pending", label: "Pending" },
	{ status: "published", label: "Published" },
	{ status: "hidden", label: "Hidden" },
	{ status: "spam", label: "Spam" },
];

/** The queue's order: newest first, or oldest first to work through a backlog. */
const SORT = {
	label: "Sort by",
	defaultValue: "",
	options: [
		{ value: "", label: "Newest first" },
		{ value: "date", label: "Oldest first" },
	],
};

/** The decisions each queue offers in a comment's row; deleting is always in its menu. */
const DECISIONS: Record<CMSCommentsView.Status, Array<{ value: string; label: string }>> = {
	pending: [
		{ value: "approve", label: "Approve" },
		{ value: "hide", label: "Hide" },
		{ value: "spam", label: "Spam" },
	],
	published: [
		{ value: "hide", label: "Hide" },
		{ value: "spam", label: "Spam" },
	],
	hidden: [
		{ value: "approve", label: "Publish" },
		{ value: "spam", label: "Spam" },
	],
	spam: [
		{ value: "approve", label: "Not spam" },
		{ value: "hide", label: "Hide" },
	],
};

/** Why a comment waits, as a moderator reads it. */
const REASONS: Record<string, string> = {
	abuse: "Has a slur or abuse",
	contact: "Has a link, email or phone",
	unsure: "Might be spam",
	busy: "Many comments at once",
	"new-commenter": "New commenter",
};

/** An empty queue with no search applied: pending is all caught up, the rest say what lands in them. */
function QueueEmpty(handle: Handle<{ status: CMSCommentsView.Status }>) {
	return () => {
		let { status } = handle.props;
		let copy = {
			pending: { title: "All caught up", description: "No comments are waiting for review." },
			published: { title: "No comments yet", description: "Published comments are listed here." },
			hidden: { title: "Nothing hidden", description: "Comments you hide are listed here." },
			spam: { title: "No spam", description: "Comments marked as spam are listed here." },
		}[status];
		return (
			<Table.Empty>
				<HeadingScope level={2}>
					<Empty kind={status === "pending" ? "cleared" : undefined} size="compact">
						<Empty.Title>{copy.title}</Empty.Title>
						<Empty.Description>{copy.description}</Empty.Description>
					</Empty>
				</HeadingScope>
			</Table.Empty>
		);
	};
}

/**
 * Builds the moderation page for one queue. Each row's decisions submit one hidden form,
 * posting `_method=PUT` with the queue it came from, so the moderator lands back on it.
 */
export function CMSCommentsView() {
	return ({ model, assets }: { model: CMSCommentsView.Model; assets: DocumentAssets }) => {
		let query = readListQuery(model.url);
		let searched = model.items.filter((item) =>
			matchesSearch(query.q, item.author, item.body, item.where, item.quote),
		);
		let sorted = sortRows(searched, query.sort, {
			title: (item) => item.author,
			date: (item) => item.createdAt,
		});
		let page = pageOf(sorted, query);

		return (
			<CMSLayout assets={assets} title="Comments" activePath={routes.cms.comments.index.href()}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Title>Comments</PageHeader.Title>
						<PageHeader.Description>
							Readers' comments on your stories. Held ones show only to their writer until you
							decide.
						</PageHeader.Description>
					</PageHeader>
					<CmsFilterBar
						id={FILTER_ID}
						url={query.url}
						tabs={QUEUES.map((queue) => ({
							label: queue.label,
							count: model.counts[queue.status],
							href: setParamHref(query.url, "status", queue.status),
							current: model.status === queue.status,
						}))}
						search={{ label: "Search comments", placeholder: "Search by name, text or story…" }}
						sort={SORT}
					/>
					{page.rows.length === 0 && query.q === "" ? <QueueEmpty status={model.status} /> : null}
					{page.rows.length === 0 && query.q !== "" ? (
						<ListEmpty query={query} noun="comments" firstRun={false} />
					) : null}
					{page.rows.length > 0 ? (
						<>
							<div id="comments-table">
								<Table.Container>
									<ListKeys filterBar={FILTER_ID} />
									<Table aria-label="Comments" density="comfortable">
										<Table.Header>
											<Table.Row>
												<Table.Column>Comment</Table.Column>
												<Table.Column
													mix={[
														raw({
															"@container ui-app-content (max-width: 40rem)": { display: "none" },
														}),
													]}
												>
													Held for
												</Table.Column>
												<Table.Column
													mix={[
														raw({
															"@container ui-app-content (max-width: 40rem)": { display: "none" },
														}),
													]}
												>
													Date
												</Table.Column>
												<Table.Column>Decision</Table.Column>
												<Table.ActionsColumn label="More decisions" />
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{page.rows.map((item) => {
												let formId = `comment-${item.id}`;
												let deleteId = `comment-delete-${item.id}`;
												return (
													<Table.Row key={item.id}>
														<Table.Cell mix={[raw({ maxInlineSize: "min(40rem, 60cqi)" })]}>
															<form id={formId} method="post" action={item.action} hidden>
																<input type="hidden" name="_method" value="PUT" />
																<input type="hidden" name="status" value={model.status} />
															</form>
															<form id={deleteId} method="post" action={item.deleteAction} hidden>
																<input type="hidden" name="_method" value="DELETE" />
																<input type="hidden" name="status" value={model.status} />
															</form>
															<span
																mix={[
																	vstack({ gap: 0.5, align: "stretch" }),
																	raw({ minInlineSize: "0" }),
																]}
															>
																<Table.RowLink
																	href={item.href}
																	target="_blank"
																	rel="noopener"
																	mix={[weight("semibold"), truncate()]}
																>
																	{item.author}
																</Table.RowLink>
																<span mix={[text("xs"), fg("neutral.muted"), truncate()]}>
																	{item.reply ? `Reply on ${item.where}` : item.where}
																</span>
																{item.quote ? (
																	<span
																		mix={[
																			text("xs"),
																			fg("neutral.muted"),
																			lineClamp(2),
																			overflowWrap("anywhere"),
																		]}
																	>
																		“{item.quote}”
																	</span>
																) : null}
																<span
																	mix={[
																		text("sm"),
																		fg("neutral"),
																		lineClamp(4),
																		overflowWrap("anywhere"),
																	]}
																>
																	{item.body}
																</span>
															</span>
														</Table.Cell>
														<Table.Cell
															mix={[
																raw({
																	"@container ui-app-content (max-width: 40rem)": {
																		display: "none",
																	},
																}),
															]}
														>
															{item.reason ? (
																<Badge color="warning" variant="secondary">
																	{REASONS[item.reason] ?? item.reason}
																</Badge>
															) : null}
														</Table.Cell>
														<DateCell date={item.createdAt} hideNarrow />
														<Table.Cell>
															<span mix={[hstack({ gap: 1, align: "center" })]}>
																{DECISIONS[model.status].map((decision, index) => (
																	<Button
																		key={decision.value}
																		type="submit"
																		form={formId}
																		name="decision"
																		value={decision.value}
																		size="sm"
																		variant={index === 0 ? "outline" : "ghost"}
																		color="neutral"
																		mix={[nowrap()]}
																	>
																		{decision.label}
																	</Button>
																))}
															</span>
														</Table.Cell>
														<Table.Actions overflowLabel="More decisions">
															<Table.Action type="submit" form={deleteId} danger>
																Delete
															</Table.Action>
														</Table.Actions>
													</Table.Row>
												);
											})}
										</Table.Body>
									</Table>
								</Table.Container>
							</div>
							<CmsPagination target="comments-table" pagination={page.pagination} />
						</>
					) : null}
				</div>
			</CMSLayout>
		);
	};
}
