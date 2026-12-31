/**
 * CMS views for serialized fiction: the story list, one story's details, cover and publishing
 * beside its chapters, and chapters in the CMS editor, their tagged Markdown in the writing
 * column and their settings in the sidebar.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { ExternalLinkIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { m } from "@sdxc/u/size";
import { text, weight } from "@sdxc/u/typography";
import { Alert, Button, Description, Input, Label, LinkButton, Select, TextArea } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { SettingsSection } from "@sdxc/ui/app/settings-section";
import { Table } from "@sdxc/ui/app/table";
import { StatusDot } from "@sdxc/ui/status-dot";

import type { Chapter } from "~/app/models/chapters";
import type { Story } from "~/app/models/stories";
import type { StoryImage } from "~/app/models/story-images";

import { storyImageSrc } from "~/app/services/stories/media";
import { CmsEditor } from "~/resources/components/cms-editor";
import { LocalTimeField } from "~/resources/components/stories/local-time-field";
import { CMSLayout } from "~/resources/layouts/cms";
import { SidebarField, SidebarSection, WritingColumn } from "~/resources/views/cms/editor";
import routes from "~/routes/web";

/** Type contracts for the story index. */
export namespace CMSStoriesIndexView {
	/** One story with how many of its chapters readers can open. */
	export interface Item {
		story: Story;
		total: number;
		published: number;
		/** Reads of every chapter together, each counted once per browser. */
		reads: number;
		/** Kudos of every chapter together. */
		kudos: number;
	}

	/** Data the index renders. */
	export interface Props {
		items: Array<Item>;
		error: string | null;
	}
}

/** Type contracts for a story's edit page. */
export namespace CMSStoryView {
	/** Data the page renders. */
	export interface Props {
		story: Story;
		cover: StoryImage | null;
		chapters: Array<Chapter>;
		/** Each chapter's anonymous reads; a chapter nobody finished yet is missing. */
		reads: Map<string, number>;
		/** Each chapter's kudos; a chapter with none is missing. */
		kudos: Map<string, number>;
		/** Characters whose profile awaits the author. */
		toReview: number;
		error: string | null;
		/** The moment the page was rendered, which tells scheduled chapters from published ones. */
		now: string;
	}
}

/** A chapter's editable fields as the editor shows them: saved, or as sent when refused. */
export interface ChapterValues {
	title: string;
	slug: string;
	note_before: string;
	note_after: string;
	status: "draft" | "published";
	/** The stored publishing instant, or `null` for none yet. */
	published_at: string | null;
	/** The chapter's body in tagged Markdown. */
	text: string;
}

/** Type contracts for a chapter's edit page. */
export namespace CMSChapterView {
	/** Data the page renders. */
	export interface Props {
		story: Story;
		chapter: Chapter;
		/** The part the chapter belongs to, shown beside its number. */
		part: string | null;
		image: StoryImage | null;
		values: ChapterValues;
		error: string | null;
		/** The moment the page was rendered, which tells a scheduled chapter from a published one. */
		now: string;
	}
}

/** Type contracts for the new chapter form. */
export namespace CMSNewChapterView {
	/** Data the form renders. */
	export interface Props {
		story: Story;
		/** The story's part titles, offered as the part field's suggestions. */
		parts: Array<string>;
		/** The number the chapter gets: the one after the story's last chapter. */
		number: number;
		fields: {
			part: string;
			title: string;
			note_before: string;
			note_after: string;
			text: string;
		};
		error: string | null;
	}
}

/** How each story status reads. */
const STATUS_LABELS: Record<string, string> = {
	ongoing: "Ongoing",
	complete: "Complete",
	hiatus: "On hiatus",
};

/** A chapter's state as the author reads it, with the color its status cell takes. */
function chapterState(chapter: Chapter, now: string) {
	if (chapter.status !== "published" || chapter.published_at === null) {
		return { label: "Draft", color: "neutral" as const };
	}
	if (chapter.published_at > now) return { label: "Scheduled", color: "warning" as const };
	return { label: "Published", color: "success" as const };
}

/** Whether readers can open the chapter: published, at a time that has come. */
function isOut(chapter: Chapter, now: string): boolean {
	return chapterState(chapter, now).label === "Published";
}

/** What publishing would do from here, given how many of the story's chapters are drafts. */
function publishHint(total: number, drafts: number): string {
	if (total === 0) return "Add a chapter or import them to publish the story.";
	if (drafts === 0) return "Every chapter is published or scheduled.";
	return "Publishes every draft up to the chapter you pick, now or at a later time. To publish one chapter, open it.";
}

/** A date as the CMS shows it. */
function shortDate(instant: string | null): string {
	if (instant === null) return "";
	return new Date(instant).toLocaleString("en", { dateStyle: "medium", timeStyle: "short" });
}

/** What the tags in a chapter's text mean, in the editor's sidebar. */
function TagHelp() {
	return () => (
		<SidebarSection title="Text format">
			<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
				Paragraphs are split by blank lines. <code>{"{% .slug %}"}</code> above a paragraph names
				its speaker; <code>{'<letter from="slug">'}</code>, <code>{'<note from="slug">'}</code>,{" "}
				<code>{'<article paper="…">'}</code> and <code>{'<decree number="…">'}</code> wrap their
				paragraphs, and <code>---</code> is a scene break. Paragraphs you keep or touch up keep
				their comments.
			</p>
		</SidebarSection>
	);
}

/** An image upload in the editor's sidebar: the file, its description and its credit. */
function SidebarImageForm(handle: Handle<{ action: string; image: StoryImage | null }>) {
	return () => {
		let { action, image } = handle.props;
		return (
			<SidebarSection title="Image">
				{image ? (
					<img
						src={storyImageSrc(image)}
						width={image.width}
						height={image.height}
						alt={image.alt}
						mix={[raw({ inlineSize: "100%", blockSize: "auto", borderRadius: "6px" })]}
					/>
				) : (
					<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
						A wide image shown under the chapter's title.
					</p>
				)}
				<form
					method="post"
					action={action}
					encType="multipart/form-data"
					mix={[vstack({ gap: 3, align: "stretch" })]}
				>
					<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
						<Label htmlFor="chapter-image-file">{image ? "Replace image" : "Image"}</Label>
						<Input
							id="chapter-image-file"
							type="file"
							name="image"
							accept="image/jpeg,image/png,image/webp"
							required={image === null}
						/>
						<Description>JPEG, PNG or WebP, up to 10 MB.</Description>
					</div>
					<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
						<Label htmlFor="chapter-image-alt">Description</Label>
						<Input id="chapter-image-alt" name="alt" autoComplete="off" value={image?.alt ?? ""} />
						<Description>Left empty, the image counts as decoration.</Description>
					</div>
					<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
						<Label htmlFor="chapter-image-credit">Credit</Label>
						<Input
							id="chapter-image-credit"
							name="credit"
							autoComplete="off"
							value={image?.credit ?? ""}
						/>
					</div>
					<div>
						<Button type="submit" variant="outline" color="neutral" size="sm">
							{image ? "Save" : "Upload"}
						</Button>
					</div>
				</form>
			</SidebarSection>
		);
	};
}

/** The id of a chapter editor's form, which the bar's button and the sidebar fields submit with. */
const CHAPTER_FORM = "chapter-form";

/** The error a refused write shows above the forms. */
function FormError(handle: Handle<{ error: string | null }>) {
	return () =>
		handle.props.error ? (
			<Alert id="story-error" color="danger">
				<Alert.Content>
					<Alert.Description>{handle.props.error}</Alert.Description>
				</Alert.Content>
			</Alert>
		) : null;
}

/**
 * An image form: the file, its description and its credit. With a current image the fields show
 * its description and credit, and saving without a file keeps the image and updates them.
 */
export function ImageForm(
	handle: Handle<{
		action: string;
		id: string;
		label: string;
		altRequired: boolean;
		image: StoryImage | null;
	}>,
) {
	return () => (
		<SettingsSection.Form action={handle.props.action} encType="multipart/form-data">
			<SettingsSection.Row>
				<SettingsSection.Label for={`${handle.props.id}-file`}>
					{handle.props.label}
				</SettingsSection.Label>
				<SettingsSection.Help>JPEG, PNG or WebP, up to 10 MB.</SettingsSection.Help>
				<SettingsSection.Control>
					<Input
						id={`${handle.props.id}-file`}
						type="file"
						name="image"
						accept="image/jpeg,image/png,image/webp"
						required={handle.props.image === null}
					/>
				</SettingsSection.Control>
			</SettingsSection.Row>
			<SettingsSection.Row>
				<SettingsSection.Label for={`${handle.props.id}-alt`}>Description</SettingsSection.Label>
				<SettingsSection.Help>
					What the image shows, for readers who cannot see it.
				</SettingsSection.Help>
				<SettingsSection.Control>
					<Input
						id={`${handle.props.id}-alt`}
						name="alt"
						autoComplete="off"
						required={handle.props.altRequired}
						value={handle.props.image?.alt ?? ""}
					/>
				</SettingsSection.Control>
			</SettingsSection.Row>
			<SettingsSection.Row>
				<SettingsSection.Label for={`${handle.props.id}-credit`}>Credit</SettingsSection.Label>
				<SettingsSection.Control>
					<Input
						id={`${handle.props.id}-credit`}
						name="credit"
						autoComplete="off"
						value={handle.props.image?.credit ?? ""}
					/>
				</SettingsSection.Control>
			</SettingsSection.Row>
			<SettingsSection.Footer>
				<SettingsSection.Save>{handle.props.image ? "Save" : "Upload"}</SettingsSection.Save>
			</SettingsSection.Footer>
		</SettingsSection.Form>
	);
}

/** The stories, newest first, with how far each has come and a form to start a new one. */
export function CMSStoriesIndexView() {
	return ({ model, assets }: { model: CMSStoriesIndexView.Props; assets: DocumentAssets }) => (
		<CMSLayout assets={assets} title="Stories" activePath={routes.cms.stories.index.href()}>
			<div mix={[vstack({ gap: 4, align: "stretch" })]}>
				<PageHeader>
					<PageHeader.Title>Stories</PageHeader.Title>
					<PageHeader.Description>
						Serialized fiction. A story's chapters come from the stories import command.
					</PageHeader.Description>
				</PageHeader>
				<FormError error={model.error} />
				{model.items.length > 0 ? (
					<Table.Container>
						<Table aria-label="Stories" density="comfortable">
							<Table.Header>
								<Table.Row>
									<Table.Column>Title</Table.Column>
									<Table.Column>Status</Table.Column>
									<Table.Column>Chapters out</Table.Column>
									<Table.Column>Reads</Table.Column>
									<Table.Column>Kudos</Table.Column>
									<Table.ActionsColumn label="Actions" />
								</Table.Row>
							</Table.Header>
							<Table.Body>
								{model.items.map(({ story, total, published, reads, kudos }) => (
									<Table.Row key={story.id}>
										<Table.Cell>
											<Table.RowLink
												href={routes.cms.stories.edit.href({ id: story.id })}
												mix={[weight("semibold")]}
											>
												{story.title}
											</Table.RowLink>
										</Table.Cell>
										<Table.StatusCell color={story.published_at ? "success" : "neutral"}>
											{story.published_at
												? (STATUS_LABELS[story.status] ?? story.status)
												: "Unpublished"}
										</Table.StatusCell>
										<Table.Cell>
											{published} of {total}
										</Table.Cell>
										<Table.Cell>{reads.toLocaleString("en")}</Table.Cell>
										<Table.Cell>{kudos.toLocaleString("en")}</Table.Cell>
										<Table.Actions>
											<LinkButton
												href={routes.cms.stories.edit.href({ id: story.id })}
												variant="ghost"
												color="neutral"
												size="sm"
											>
												Edit
											</LinkButton>
										</Table.Actions>
									</Table.Row>
								))}
							</Table.Body>
						</Table>
					</Table.Container>
				) : null}
				<SettingsSection>
					<SettingsSection.Header>
						<SettingsSection.Title>New story</SettingsSection.Title>
						<SettingsSection.Description>
							Creates an unpublished story to import chapters into.
						</SettingsSection.Description>
					</SettingsSection.Header>
					<SettingsSection.Form action={routes.cms.stories.create.href()}>
						<SettingsSection.Row>
							<SettingsSection.Label for="story-new-title">Title</SettingsSection.Label>
							<SettingsSection.Control>
								<Input id="story-new-title" name="title" autoComplete="off" required />
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Row>
							<SettingsSection.Label for="story-new-slug">Slug</SettingsSection.Label>
							<SettingsSection.Help>Derived from the title when blank.</SettingsSection.Help>
							<SettingsSection.Control>
								<Input id="story-new-slug" name="slug" autoComplete="off" />
							</SettingsSection.Control>
						</SettingsSection.Row>
						<SettingsSection.Footer>
							<SettingsSection.Save>Create story</SettingsSection.Save>
						</SettingsSection.Footer>
					</SettingsSection.Form>
				</SettingsSection>
			</div>
		</CMSLayout>
	);
}

/** A story's details, cover and publishing, with every chapter and its state below. */
export function CMSStoryView() {
	return ({ model, assets }: { model: CMSStoryView.Props; assets: DocumentAssets }) => {
		let { story, cover, chapters, now } = model;
		let lastOut = chapters.filter((chapter) => isOut(chapter, now)).at(-1);
		let drafts = chapters.filter((chapter) => chapter.status === "draft");
		let index = routes.cms.stories.index.href();

		return (
			<CMSLayout assets={assets} title={story.title} activePath={index}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Crumbs aria-label="Breadcrumb">
							<PageHeader.Crumb href={index}>Stories</PageHeader.Crumb>
							<PageHeader.Crumb current>{story.title}</PageHeader.Crumb>
						</PageHeader.Crumbs>
						<PageHeader.Parent href={index}>Stories</PageHeader.Parent>
						<PageHeader.Title>{story.title}</PageHeader.Title>
						<PageHeader.Description>
							{story.published_at
								? `Published ${shortDate(story.published_at)}.`
								: "Not published yet. It needs a cover first."}
						</PageHeader.Description>
						<PageHeader.Actions>
							<LinkButton href={routes.cms.chapters.new.href({ storyId: story.id })} size="sm">
								New chapter
							</LinkButton>
							<LinkButton
								href={routes.cms.characters.index.href({ storyId: story.id })}
								variant="outline"
								color="neutral"
								size="sm"
							>
								{model.toReview > 0 ? `Characters (${model.toReview} to review)` : "Characters"}
							</LinkButton>
							{story.published_at ? (
								<LinkButton
									href={routes.story.href({ story: story.slug })}
									target="_blank"
									rel="noopener"
									variant="outline"
									color="neutral"
									size="sm"
								>
									<ExternalLinkIcon size={16} aria-hidden="true" />
									View
								</LinkButton>
							) : null}
						</PageHeader.Actions>
					</PageHeader>
					<FormError error={model.error} />

					<SettingsSection>
						<SettingsSection.Header>
							<SettingsSection.Title>Publish</SettingsSection.Title>
							<SettingsSection.Description>
								{lastOut ? `Out through chapter ${lastOut.number}. ` : "No chapter is out yet. "}
								{publishHint(chapters.length, drafts.length)}
							</SettingsSection.Description>
						</SettingsSection.Header>
						{drafts.length > 0 ? (
							<SettingsSection.Form action={routes.cms.storyPublish.href({ id: story.id })}>
								<SettingsSection.Row>
									<SettingsSection.Label for="publish-through">
										Through chapter
									</SettingsSection.Label>
									<SettingsSection.Control>
										<Select id="publish-through" name="through">
											{drafts.map((chapter) => (
												<Select.Option value={String(chapter.number)}>
													{chapter.number}. {chapter.title}
												</Select.Option>
											))}
										</Select>
									</SettingsSection.Control>
								</SettingsSection.Row>
								<SettingsSection.Row>
									<SettingsSection.Label for="publish-at">When</SettingsSection.Label>
									<SettingsSection.Help>Blank publishes them now.</SettingsSection.Help>
									<SettingsSection.Control>
										<LocalTimeField id="publish-at" value={null} />
									</SettingsSection.Control>
								</SettingsSection.Row>
								<SettingsSection.Footer>
									<SettingsSection.Save>Publish</SettingsSection.Save>
								</SettingsSection.Footer>
							</SettingsSection.Form>
						) : null}
					</SettingsSection>

					<SettingsSection>
						<SettingsSection.Header>
							<SettingsSection.Title>Cover</SettingsSection.Title>
							<SettingsSection.Description>
								Shown on the story page and the story list, at 2:3.
							</SettingsSection.Description>
						</SettingsSection.Header>
						{cover ? (
							<img
								src={storyImageSrc(cover)}
								width={cover.width}
								height={cover.height}
								alt={cover.alt}
								mix={[raw({ inlineSize: "160px", blockSize: "auto", borderRadius: "6px" })]}
							/>
						) : null}
						<ImageForm
							action={routes.cms.storyCover.href({ id: story.id })}
							id="cover"
							label={cover ? "Replace cover" : "Cover"}
							altRequired
							image={cover}
						/>
					</SettingsSection>

					<SettingsSection>
						<SettingsSection.Header>
							<SettingsSection.Title>Details</SettingsSection.Title>
						</SettingsSection.Header>
						<SettingsSection.Form action={routes.cms.stories.update.href({ id: story.id })}>
							<input type="hidden" name="_method" value="PUT" />
							<SettingsSection.Row>
								<SettingsSection.Label for="story-title">Title</SettingsSection.Label>
								<SettingsSection.Control>
									<Input id="story-title" name="title" defaultValue={story.title} required />
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="story-slug">Slug</SettingsSection.Label>
								<SettingsSection.Help>
									Changing it moves every chapter's address.
								</SettingsSection.Help>
								<SettingsSection.Control>
									<Input id="story-slug" name="slug" defaultValue={story.slug} />
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="story-status">Status</SettingsSection.Label>
								<SettingsSection.Control>
									<Select id="story-status" name="status">
										{(["ongoing", "complete", "hiatus"] as const).map((status) => (
											<Select.Option key={status} value={status} selected={story.status === status}>
												{STATUS_LABELS[status]}
											</Select.Option>
										))}
									</Select>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="story-rating">Rating</SettingsSection.Label>
								<SettingsSection.Control>
									<Select id="story-rating" name="rating">
										{(["general", "teen", "mature", "explicit"] as const).map((rating) => (
											<Select.Option key={rating} value={rating} selected={story.rating === rating}>
												{rating[0]!.toUpperCase() + rating.slice(1)}
											</Select.Option>
										))}
									</Select>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="story-fandom">Fandom</SettingsSection.Label>
								<SettingsSection.Control>
									<Input id="story-fandom" name="fandom" defaultValue={story.fandom} />
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="story-external">Also on</SettingsSection.Label>
								<SettingsSection.Help>Its page elsewhere, such as Wattpad.</SettingsSection.Help>
								<SettingsSection.Control>
									<Input
										id="story-external"
										name="external_url"
										type="url"
										defaultValue={story.external_url ?? ""}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row layout="stacked">
								<SettingsSection.Label for="story-summary">Summary</SettingsSection.Label>
								<SettingsSection.Help>
									Paragraphs split by a blank line; the first is the story's description.
								</SettingsSection.Help>
								<SettingsSection.Control>
									<TextArea
										id="story-summary"
										name="summary"
										rows={8}
										defaultValue={story.summary}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Footer>
								<SettingsSection.Save>Save story</SettingsSection.Save>
							</SettingsSection.Footer>
						</SettingsSection.Form>
					</SettingsSection>

					{chapters.length > 0 ? (
						<Table.Container>
							<Table aria-label="Chapters" density="compact">
								<Table.Header>
									<Table.Row>
										<Table.Column>Chapter</Table.Column>
										<Table.Column>State</Table.Column>
										<Table.Column>Date</Table.Column>
										<Table.Column>Words</Table.Column>
										<Table.Column>Reads</Table.Column>
										<Table.Column>Kudos</Table.Column>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{chapters.map((chapter) => {
										let state = chapterState(chapter, now);
										return (
											<Table.Row key={chapter.id}>
												<Table.Cell>
													<Table.RowLink
														href={routes.cms.chapters.edit.href({
															storyId: story.id,
															id: chapter.id,
														})}
													>
														{chapter.number}. {chapter.title}
													</Table.RowLink>
												</Table.Cell>
												<Table.StatusCell color={state.color}>{state.label}</Table.StatusCell>
												<Table.Cell mix={[text("sm"), fg("neutral.muted")]}>
													{shortDate(chapter.published_at)}
												</Table.Cell>
												<Table.Cell mix={[text("sm")]}>
													{chapter.word_count.toLocaleString("en")}
												</Table.Cell>
												<Table.Cell mix={[text("sm")]}>
													{(model.reads.get(chapter.id) ?? 0).toLocaleString("en")}
												</Table.Cell>
												<Table.Cell mix={[text("sm")]}>
													{(model.kudos.get(chapter.id) ?? 0).toLocaleString("en")}
												</Table.Cell>
											</Table.Row>
										);
									})}
								</Table.Body>
							</Table>
						</Table.Container>
					) : null}
				</div>
			</CMSLayout>
		);
	};
}

/** One chapter in the CMS editor: its text in the writing column, its settings beside it. */
export function CMSChapterView() {
	return ({ model, assets }: { model: CMSChapterView.Props; assets: DocumentAssets }) => {
		let { story, chapter, values, image } = model;
		let storyHref = routes.cms.stories.edit.href({ id: story.id });
		let ids = { storyId: story.id, id: chapter.id };
		let state = chapterState(chapter, model.now);
		let place = model.part
			? `Chapter ${chapter.number} · ${model.part}`
			: `Chapter ${chapter.number}`;

		return (
			<CMSLayout
				assets={assets}
				title={`Chapter ${chapter.number}: ${chapter.title}`}
				activePath={routes.cms.stories.index.href()}
			>
				<CmsEditor
					form={CHAPTER_FORM}
					back={{ href: storyHref, label: story.title }}
					title={place}
					status={
						model.error ? (
							<StatusDot color="danger">Not saved</StatusDot>
						) : (
							<StatusDot color={state.color}>{state.label}</StatusDot>
						)
					}
					preview={
						<LinkButton
							href={routes.cms.chapterPreview.href(ids)}
							target="_blank"
							rel="noopener"
							variant="outline"
							color="neutral"
							size="sm"
						>
							<ExternalLinkIcon size={16} aria-hidden="true" />
							Preview
						</LinkButton>
					}
					primary={
						<Button type="submit" form={CHAPTER_FORM} color="brand" size="sm">
							Save chapter
						</Button>
					}
					sidebar={
						<div mix={[vstack({ gap: 6, align: "stretch" })]}>
							<FormError error={model.error} />
							<SidebarSection title="Publishing">
								<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
									<Label htmlFor="chapter-status">State</Label>
									<Select id="chapter-status" name="status" form={CHAPTER_FORM}>
										<Select.Option value="draft" selected={values.status !== "published"}>
											Draft
										</Select.Option>
										<Select.Option value="published" selected={values.status === "published"}>
											Published
										</Select.Option>
									</Select>
								</div>
								<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
									<Label htmlFor="chapter-at">Publish at</Label>
									<LocalTimeField id="chapter-at" form={CHAPTER_FORM} value={values.published_at} />
									<Description>
										A later time schedules it. Blank keeps its date, or publishes it now.
									</Description>
								</div>
								<SidebarField
									form={CHAPTER_FORM}
									id="chapter-slug"
									name="slug"
									label="Slug"
									value={values.slug}
									description="Old links still arrive after a change."
								/>
								<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
									{chapter.word_count.toLocaleString("en")} words.
								</p>
							</SidebarSection>
							<SidebarSection title="After the chapter">
								<SidebarField
									form={CHAPTER_FORM}
									id="chapter-after"
									name="note_after"
									label="Note after the chapter"
									value={values.note_after}
									rows={4}
									description="Markdown, folded after the text."
								/>
							</SidebarSection>
							<SidebarImageForm action={routes.cms.chapterImage.href(ids)} image={image} />
							<TagHelp />
						</div>
					}
					settingsLabel="Settings"
					sidebarTitle="Chapter settings"
					mix={[raw({ margin: "calc(-1 * var(--ui-app-gutter, 1rem))", inlineSize: "auto" })]}
				>
					<WritingColumn
						form={CHAPTER_FORM}
						action={routes.cms.chapters.update.href(ids)}
						editing
						title={{ name: "title", value: values.title, placeholder: "Give this chapter a title" }}
						summary={{
							name: "note_before",
							label: "Note before the chapter",
							value: values.note_before,
							placeholder: "A note before the chapter, folded above its text (Markdown)",
							multiline: true,
						}}
						body={{
							name: "text",
							label: "Chapter text",
							value: values.text,
							placeholder: "Paste or write the chapter in tagged Markdown…",
							plain: true,
						}}
						saveLabel="Save chapter"
					/>
				</CmsEditor>
			</CMSLayout>
		);
	};
}

/** A new chapter in the CMS editor, added as a draft; a pasted heading fills its place. */
export function CMSNewChapterView() {
	return ({ model, assets }: { model: CMSNewChapterView.Props; assets: DocumentAssets }) => {
		let { story, fields } = model;
		let storyHref = routes.cms.stories.edit.href({ id: story.id });

		return (
			<CMSLayout assets={assets} title="New chapter" activePath={routes.cms.stories.index.href()}>
				<CmsEditor
					form={CHAPTER_FORM}
					back={{ href: storyHref, label: story.title }}
					title="New chapter"
					status={
						model.error ? (
							<StatusDot color="danger">Not saved</StatusDot>
						) : (
							<StatusDot color="neutral">Not saved yet</StatusDot>
						)
					}
					primary={
						<Button type="submit" form={CHAPTER_FORM} color="brand" size="sm">
							Add draft
						</Button>
					}
					sidebar={
						<div mix={[vstack({ gap: 6, align: "stretch" })]}>
							<FormError error={model.error} />
							<SidebarSection title="Place">
								<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
									Goes in as chapter {model.number}, after the last one.
								</p>
								<div mix={[vstack({ gap: 1.5, align: "stretch" })]}>
									<Label htmlFor="chapter-part">Part</Label>
									<Input
										id="chapter-part"
										name="part"
										form={CHAPTER_FORM}
										list="chapter-parts"
										autoComplete="off"
										defaultValue={fields.part}
									/>
									<datalist id="chapter-parts">
										{model.parts.map((part) => (
											<option value={part} />
										))}
									</datalist>
									<Description>A new name starts a new part.</Description>
								</div>
								<p mix={[m(0), text("sm"), fg("neutral.muted")]}>
									A first line like “# Chapter Eighty-Six - Fifth Year: Title” fills the part and
									title.
								</p>
							</SidebarSection>
							<SidebarSection title="After the chapter">
								<SidebarField
									form={CHAPTER_FORM}
									id="chapter-after"
									name="note_after"
									label="Note after the chapter"
									value={fields.note_after}
									rows={4}
									description="Markdown, folded after the text."
								/>
							</SidebarSection>
							<TagHelp />
						</div>
					}
					settingsLabel="Settings"
					sidebarTitle="Chapter settings"
					mix={[raw({ margin: "calc(-1 * var(--ui-app-gutter, 1rem))", inlineSize: "auto" })]}
				>
					<WritingColumn
						form={CHAPTER_FORM}
						action={routes.cms.chapters.create.href({ storyId: story.id })}
						editing={false}
						title={{
							name: "title",
							value: fields.title,
							placeholder: "Give this chapter a title",
							optional: true,
						}}
						summary={{
							name: "note_before",
							label: "Note before the chapter",
							value: fields.note_before,
							placeholder: "A note before the chapter, folded above its text (Markdown)",
							multiline: true,
						}}
						body={{
							name: "text",
							label: "Chapter text",
							value: fields.text,
							placeholder: "Paste or write the chapter in tagged Markdown…",
							plain: true,
						}}
						saveLabel="Add draft"
					/>
				</CmsEditor>
			</CMSLayout>
		);
	};
}
