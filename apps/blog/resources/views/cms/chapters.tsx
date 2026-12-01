/**
 * Views for managing a story's chapters in the CMS. `CMSChaptersIndexView` lists them with
 * their story and number under status tabs; `CMSChaptersActionView` is the editor, the
 * chapter's text in the writing column beside its story, number and placement.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { ExternalLinkIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { hstack, vstack } from "@sdxc/u/layout";
import { text, truncate, weight } from "@sdxc/u/typography";
import { Alert, Button, Description, Label, Link, LinkButton, Select } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { Table } from "@sdxc/ui/app/table";

import type { ChapterViewModel } from "~/app/http/view-models/cms/chapters";
import type { PlacementViewModel } from "~/app/http/view-models/cms/placement";

import { CmsEditor } from "~/resources/components/cms-editor";
import { CmsFilterBar, CmsPagination } from "~/resources/components/cms-list-bars";
import { CMSLayout } from "~/resources/layouts/cms";
import { DateCell } from "~/resources/views/cms/cells";
import {
	editorStatus,
	isScheduled,
	SidebarField,
	SidebarSection,
	WritingColumn,
} from "~/resources/views/cms/editor";
import {
	DeleteAction,
	ListEmpty,
	ListKeys,
	matchesSearch,
	pageOf,
	readListQuery,
	SORT_OPTIONS,
	sortRows,
	statusTab,
} from "~/resources/views/cms/list";
import { PlacementFields } from "~/resources/views/cms/placement";
import routes from "~/routes/web";

/** Type contracts for the CMS chapters list page. */
export namespace CMSChaptersIndexView {
	/** Data required to render the chapters list. */
	export interface Props {
		items: Array<ChapterViewModel.Row>;
	}
}

/** Type contracts for the CMS chapter create and edit form. */
export namespace CMSChaptersActionView {
	/** The form's heading, behavior and values, and where the chapter is filed. */
	export interface Props extends ChapterViewModel.Form {
		/** The collections it can be filed in and where it is filed. */
		placement: PlacementViewModel.Form;
	}
}

/** The filter bar's id, whose search field `/` focuses. */
const FILTER_ID = "chapters-filters";

/** The editor form's id, which the bar's buttons, ⌘S and the sidebar's fields submit with. */
const FORM_ID = "chapter-form";

/** The status tabs' values, in the order they show. */
type Status = "all" | "published" | "scheduled";

/**
 * Lists every chapter, scheduled ones included, each with its story and number. Search reads
 * the title, slug and story, and a search or tab is in the address, so a filtered list is a link.
 */
export function CMSChaptersIndexView() {
	return ({ model, assets }: { model: CMSChaptersIndexView.Props; assets: DocumentAssets }) => {
		let query = readListQuery();
		let searched = model.items.filter((item) =>
			matchesSearch(query.q, item.title, item.slug, item.story),
		);
		let inStatus = (status: Status) =>
			searched.filter((item) => status === "all" || (status === "scheduled") === item.preview);
		let sorted = sortRows(inStatus(query.status as Status), query.sort, {
			title: (item) => item.title,
			date: (item) => item.publishedAt,
		});
		let page = pageOf(sorted, query);
		let newChapter = (
			<LinkButton href={routes.cms.chapters.new.href()} color="brand" size="sm">
				New chapter
			</LinkButton>
		);

		return (
			<CMSLayout assets={assets} title="Chapters" activePath={routes.cms.chapters.index.href()}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Title>Chapters</PageHeader.Title>
						<PageHeader.Actions>{newChapter}</PageHeader.Actions>
						<PageHeader.Description>
							The chapters of your stories, live and scheduled.
						</PageHeader.Description>
					</PageHeader>
					<CmsFilterBar
						id={FILTER_ID}
						url={query.url}
						tabs={[
							statusTab(query, "all", "All", inStatus("all").length),
							statusTab(query, "published", "Published", inStatus("published").length),
							statusTab(query, "scheduled", "Scheduled", inStatus("scheduled").length),
						]}
						search={{ label: "Search chapters", placeholder: "Search by title or story…" }}
						sort={SORT_OPTIONS}
					/>
					{page.rows.length === 0 ? (
						<ListEmpty
							query={query}
							noun="chapters"
							firstRun={model.items.length === 0}
							action={newChapter}
						/>
					) : (
						<>
							<div id="chapters-table">
								<Table.Container>
									<ListKeys filterBar={FILTER_ID} />
									<Table aria-label="Chapters" density="comfortable">
										<Table.Header>
											<Table.Row>
												<Table.Column>Title</Table.Column>
												<Table.Column>Status</Table.Column>
												<Table.Column
													mix={[
														raw({
															"@container ui-app-content (max-width: 40rem)": { display: "none" },
														}),
													]}
												>
													Date
												</Table.Column>
												<Table.ActionsColumn label="Actions" />
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{page.rows.map((item) => (
												<Table.Row key={item.id}>
													<Table.Cell mix={[raw({ maxInlineSize: "min(36rem, 60cqi)" })]}>
														<span
															mix={[
																vstack({ gap: 0.5, align: "stretch" }),
																raw({ minInlineSize: "0" }),
															]}
														>
															<Table.RowLink
																href={item.href}
																mix={[weight("semibold"), truncate()]}
															>
																{item.title}
															</Table.RowLink>
															<span mix={[text("xs"), fg("neutral.muted"), truncate()]}>
																{item.story
																	? `${item.story} · Chapter ${item.chapterNumber}`
																	: `/${item.slug}`}
															</span>
														</span>
													</Table.Cell>
													<Table.StatusCell color={item.preview ? "warning" : "success"}>
														{item.preview ? "Scheduled" : "Published"}
													</Table.StatusCell>
													<DateCell date={item.publishedAt} hideNarrow />
													<Table.Actions>
														<LinkButton
															href={item.publicHref}
															variant="ghost"
															color="neutral"
															size="sm"
														>
															View
														</LinkButton>
														<DeleteAction
															id={`chapter-${item.id}`}
															name={item.title}
															noun="chapter"
															action={item.deleteAction}
														/>
													</Table.Actions>
												</Table.Row>
											))}
										</Table.Body>
									</Table>
								</Table.Container>
							</div>
							<CmsPagination target="chapters-table" pagination={page.pagination} />
						</>
					)}
				</div>
			</CMSLayout>
		);
	};
}

/**
 * The chapter editor: the title and Markdown body in the writing column, and the story, number,
 * author note, publishing and placement in the sidebar, all saved by one form. A refused save
 * says why above the column and keeps everything typed.
 */
export function CMSChaptersActionView() {
	return ({ model, assets }: { model: CMSChaptersActionView.Props; assets: DocumentAssets }) => {
		let { action, deleteAction, error, mode, placement, publicHref, stories, title } = model;
		let { values } = model;
		let editing = mode === "edit";
		let scheduled = isScheduled(values.published_at);
		let saveLabel = editing ? "Save chapter" : "Create chapter";

		return (
			<CMSLayout assets={assets} title={title} activePath={routes.cms.chapters.index.href()}>
				<CmsEditor
					form={FORM_ID}
					back={{ href: routes.cms.chapters.index.href(), label: "Chapters" }}
					title={values.title || "New chapter"}
					status={editorStatus(editing, scheduled, error !== undefined)}
					preview={
						publicHref && editing ? (
							<LinkButton
								href={publicHref}
								target="_blank"
								rel="noopener"
								variant="outline"
								color="neutral"
								size="sm"
							>
								<ExternalLinkIcon size={16} aria-hidden="true" />
								View
							</LinkButton>
						) : null
					}
					primary={
						<Button type="submit" form={FORM_ID} color="brand" size="sm">
							{saveLabel}
						</Button>
					}
					sidebar={
						<div mix={[vstack({ gap: 6, align: "stretch" })]}>
							<SidebarSection title="Story">
								<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
									<Label htmlFor="story_id">Story</Label>
									<Select id="story_id" name="story_id" form={FORM_ID} required>
										<Select.Option value="" selected={values.story_id === ""}>
											Pick a story
										</Select.Option>
										{stories.map((story) => (
											<Select.Option
												key={story.id}
												value={story.id}
												selected={values.story_id === story.id}
											>
												{story.title}
											</Select.Option>
										))}
									</Select>
									{stories.length === 0 ? (
										<Description>
											No stories yet.{" "}
											<Link href={`${routes.cms.topics.new.href()}?type=story`}>Create one</Link>
										</Description>
									) : null}
								</div>
								<SidebarField
									form={FORM_ID}
									id="chapter_number"
									name="chapter_number"
									label="Chapter number"
									value={values.chapter_number}
									required
									placeholder="3, or 3.5 for an interlude"
									description="Its place in the story, whatever its publish date."
								/>
								<SidebarField
									form={FORM_ID}
									id="author_note"
									name="author_note"
									label="Author note"
									value={values.author_note}
									rows={4}
									description="Shown before the chapter, such as content warnings."
								/>
							</SidebarSection>
							<SidebarSection title="Publishing">
								<SidebarField
									form={FORM_ID}
									id="published_at"
									name="published_at"
									label="Publish on"
									type="date"
									value={values.published_at}
									description="A later date schedules it; empty publishes on save."
								/>
								<SidebarField
									form={FORM_ID}
									id="slug"
									name="slug"
									label="Slug"
									value={values.slug}
									readOnly={editing}
									placeholder="The story's slug and the number"
									description={editing ? "Fixed once saved, so links keep working." : undefined}
								/>
							</SidebarSection>
							<SidebarSection title="Placement">
								<PlacementFields form={FORM_ID} placement={placement} />
							</SidebarSection>
							{deleteAction && editing ? (
								<div mix={[hstack({ gap: 2 })]}>
									<DeleteAction
										id="chapter"
										name={values.title}
										noun="chapter"
										action={deleteAction}
										consequence="is removed, and its permalink answers that it was deleted."
										prominent
									/>
								</div>
							) : null}
						</div>
					}
					settingsLabel="Settings"
					sidebarTitle="Chapter settings"
					mix={[raw({ margin: "calc(-1 * var(--ui-app-gutter, 1rem))", inlineSize: "auto" })]}
				>
					{error ? (
						<Alert id="chapter-error" color="danger">
							<Alert.Content>
								<Alert.Description>{error}</Alert.Description>
							</Alert.Content>
						</Alert>
					) : null}
					<WritingColumn
						form={FORM_ID}
						action={action}
						editing={editing}
						title={{ name: "title", value: values.title, placeholder: "Give this chapter a title" }}
						body={{
							name: "content",
							label: "Content",
							value: values.content,
							placeholder: "Write in Markdown…",
						}}
						saveLabel={saveLabel}
					/>
				</CmsEditor>
			</CMSLayout>
		);
	};
}
