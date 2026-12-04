/**
 * Views for managing topics in the CMS: `CMSTopicsIndexView` lists every topic, the kinds' and
 * the author's under their own tabs, with its type, public address and query, and
 * `CMSTopicFormView` is the form page, with a collection's metadata under its fixed type.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { ExternalLinkIcon } from "@sdxc/icons";
import { iife } from "@sdxc/iife";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { font, text, truncate, weight } from "@sdxc/u/typography";
import { Alert, FilterLinks, Input, LinkButton, Select, TextArea } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { SettingsSection } from "@sdxc/ui/app/settings-section";
import { Table } from "@sdxc/ui/app/table";

import type { TopicViewModel } from "~/app/http/view-models/cms/topics";

import { TOPIC_TYPE_LABELS } from "~/app/http/view-models/cms/topics";
import { NOTEBOOK_COLORS } from "~/app/models/notebooks";
import { PROJECT_KINDS, PROJECT_STATUSES } from "~/app/models/projects";
import { STORY_STATUSES } from "~/app/models/stories";
import { CmsFilterBar, CmsPagination } from "~/resources/components/cms-list-bars";
import { CMSLayout } from "~/resources/layouts/cms";
import { TextCell } from "~/resources/views/cms/cells";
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
import routes from "~/routes/web";

/** Type contracts for the topic index screen. */
export namespace CMSTopicsIndexView {
	/** One topic in the index table. */
	export interface Item {
		id: string;
		title: string;
		/** The topic's public page. */
		path: string;
		query: string;
		/** Whether it is a plain saved search or a collection, and which. */
		type: TopicViewModel.Type;
		/** A kind's topic, which has no delete action. */
		builtIn: boolean;
		/** When the topic was created, as an ISO string. */
		createdAt: string;
		href: string;
		deleteAction: string;
	}

	/** Data required to render the topic index screen. */
	export interface Props {
		items: Array<Item>;
	}
}

/** Type contracts for the topic create and edit screen. */
export namespace CMSTopicFormView {
	/** The editable fields, as the form shows them, every collection type's metadata among them. */
	export interface Values extends TopicViewModel.Values {}

	/** Data required to render the topic form. */
	export interface Props {
		title: string;
		action: string;
		mode: "new" | "edit";
		/** A kind's topic, whose slug and query show read-only. */
		builtIn: boolean;
		/** The topic's public page, linked while editing a saved topic. */
		path?: string;
		/** The destroy route of an author's saved topic; absent for a kind's or a new one. */
		deleteAction?: string;
		values: Values;
		/** Why the last save was refused, or `null`. */
		error: string | null;
	}
}

/** The filter bar's id, whose search field `/` focuses. */
const FILTER_ID = "topics-filters";

/** The tabs' status values: every topic, a kind's, or one the author saved. */
type Status = "all" | "kind" | "author";

/** Hides a secondary column when the content pane is narrow. */
function secondary() {
	return raw({ "@container ui-app-content (max-width: 40rem)": { display: "none" } });
}

/**
 * Lists every topic, the kinds' and the author's under their own tabs. Search reads the title,
 * address and query; a kind's topic offers no delete, since its page always exists.
 */
export function CMSTopicsIndexView() {
	return ({ model, assets }: { model: CMSTopicsIndexView.Props; assets: DocumentAssets }) => {
		let query = readListQuery();
		let searched = model.items.filter((item) =>
			matchesSearch(query.q, item.title, item.path, item.query),
		);
		let inStatus = (status: Status) =>
			searched.filter((item) => status === "all" || (status === "kind") === item.builtIn);
		let sorted = sortRows(inStatus(query.status as Status), query.sort, {
			title: (item) => item.title,
			date: (item) => item.createdAt,
		});
		let page = pageOf(sorted, query);
		let newTopic = (
			<LinkButton href={routes.cms.topics.new.href()} color="brand" size="sm">
				New topic
			</LinkButton>
		);

		return (
			<CMSLayout assets={assets} title="Topics" activePath={routes.cms.topics.index.href()}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Title>Topics</PageHeader.Title>
						<PageHeader.Actions>{newTopic}</PageHeader.Actions>
						<PageHeader.Description>
							Saved searches and collections, each listed on its own page with its feeds.
						</PageHeader.Description>
					</PageHeader>
					<CmsFilterBar
						id={FILTER_ID}
						url={query.url}
						tabs={[
							statusTab(query, "all", "All", inStatus("all").length),
							statusTab(query, "kind", "Kinds", inStatus("kind").length),
							statusTab(query, "author", "Yours", inStatus("author").length),
						]}
						search={{ label: "Search topics", placeholder: "Search by title or query…" }}
						sort={SORT_OPTIONS}
					/>
					{page.rows.length === 0 ? (
						<ListEmpty
							query={query}
							noun="topics"
							firstRun={model.items.length === 0}
							action={newTopic}
						/>
					) : (
						<>
							<div id="topics-table">
								<Table.Container>
									<ListKeys filterBar={FILTER_ID} />
									<Table aria-label="Topics" density="comfortable">
										<Table.Header>
											<Table.Row>
												<Table.Column>Title</Table.Column>
												<Table.Column>Type</Table.Column>
												<Table.Column mix={[secondary()]}>Query</Table.Column>
												<Table.ActionsColumn label="Actions" />
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{page.rows.map((item) => (
												<Table.Row key={item.id}>
													<Table.Cell mix={[raw({ maxInlineSize: "min(28rem, 45cqi)" })]}>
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
																{item.path}
															</span>
														</span>
													</Table.Cell>
													<Table.StatusCell color={item.builtIn ? "neutral" : "brand"}>
														{item.builtIn ? "Kind" : TOPIC_TYPE_LABELS[item.type]}
													</Table.StatusCell>
													<TextCell
														value={item.query}
														maxInlineSize="20rem"
														hideBelow="40rem"
														mono
													/>
													<Table.Actions>
														<LinkButton href={item.href} variant="ghost" color="neutral" size="sm">
															Edit
														</LinkButton>
														<LinkButton href={item.path} variant="ghost" color="neutral" size="sm">
															View
														</LinkButton>
														{item.builtIn ? null : (
															<DeleteAction
																id={`topic-${item.id}`}
																name={item.title}
																noun="topic"
																action={item.deleteAction}
															/>
														)}
													</Table.Actions>
												</Table.Row>
											))}
										</Table.Body>
									</Table>
								</Table.Container>
							</div>
							<CmsPagination target="topics-table" pagination={page.pagination} />
						</>
					)}
				</div>
			</CMSLayout>
		);
	};
}

/**
 * The topic form page. A new topic's type is picked by the links above the form, and is fixed
 * once saved; a kind's topic shows its slug and query read-only and unnamed, so the browser
 * submits only its title and description. A refused save shows why above the fields.
 */
export function CMSTopicFormView() {
	return ({ model, assets }: { model: CMSTopicFormView.Props; assets: DocumentAssets }) => {
		let { values, builtIn } = model;
		let editing = model.mode === "edit";
		let collection = values.type !== "topic";

		return (
			<CMSLayout assets={assets} title={model.title} activePath={routes.cms.topics.index.href()}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Crumbs aria-label="Breadcrumb">
							<PageHeader.Crumb href={routes.cms.topics.index.href()}>Topics</PageHeader.Crumb>
							<PageHeader.Crumb current>{model.title}</PageHeader.Crumb>
						</PageHeader.Crumbs>
						<PageHeader.Parent href={routes.cms.topics.index.href()}>Topics</PageHeader.Parent>
						<PageHeader.Title>{model.title}</PageHeader.Title>
						<PageHeader.Description>
							{iife(() => {
								if (model.path) return `Listed at ${model.path}.`;
								if (collection) return "A collection with its own page and feeds.";
								return "A saved search with its own page and feeds.";
							})}
						</PageHeader.Description>
						<PageHeader.Actions>
							{model.path ? (
								<LinkButton
									href={model.path}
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
							{model.deleteAction && !builtIn ? (
								<DeleteAction
									id="topic"
									name={values.title}
									noun="topic"
									action={model.deleteAction}
									prominent
								/>
							) : null}
						</PageHeader.Actions>
					</PageHeader>
					{editing ? null : <TypePicker current={values.type} query={values.query} />}
					{model.error ? (
						<Alert id="topic-error" color="danger">
							<Alert.Content>
								<Alert.Description>{model.error}</Alert.Description>
							</Alert.Content>
						</Alert>
					) : null}
					<SettingsSection>
						<SettingsSection.Header>
							<SettingsSection.Title>{TOPIC_TYPE_LABELS[values.type]}</SettingsSection.Title>
							<SettingsSection.Description>
								{sectionDescription(builtIn, collection)}
							</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Form action={model.action}>
							{editing ? <input type="hidden" name="_method" value="PUT" /> : null}
							{editing ? (
								<SettingsSection.Row>
									<SettingsSection.Label for="topic-type">Type</SettingsSection.Label>
									<SettingsSection.Help>Fixed once created.</SettingsSection.Help>
									<SettingsSection.Control>
										<Input
											id="topic-type"
											defaultValue={TOPIC_TYPE_LABELS[values.type]}
											readOnly
											disabled
										/>
									</SettingsSection.Control>
								</SettingsSection.Row>
							) : (
								<input type="hidden" name="type" value={values.type} />
							)}
							<SettingsSection.Row>
								<SettingsSection.Label for="topic-title">Title</SettingsSection.Label>
								<SettingsSection.Control>
									<Input
										id="topic-title"
										name="title"
										defaultValue={values.title}
										autoComplete="off"
										required
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="topic-slug">Slug</SettingsSection.Label>
								<SettingsSection.Help>
									{builtIn ? "Fixed for a kind." : "Derived from the title when blank."}
								</SettingsSection.Help>
								<SettingsSection.Control>
									<Input
										id="topic-slug"
										name={builtIn ? undefined : "slug"}
										defaultValue={values.slug}
										autoComplete="off"
										placeholder="Derived from the title when blank"
										readOnly={builtIn}
										disabled={builtIn}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="topic-query">Query</SettingsSection.Label>
								<SettingsSection.Help>
									{queryHelp(builtIn, collection, editing)}
								</SettingsSection.Help>
								<SettingsSection.Control>
									<Input
										id="topic-query"
										name={builtIn ? undefined : "query"}
										defaultValue={values.query}
										autoComplete="off"
										placeholder={
											collection ? "What is filed in it" : "tag:remix -kind:bookmark order:desc"
										}
										required={!builtIn && (!collection || editing)}
										readOnly={builtIn}
										disabled={builtIn}
										mix={[font("mono")]}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row layout="stacked">
								<SettingsSection.Label for="topic-description">Description</SettingsSection.Label>
								<SettingsSection.Help>
									Markdown, shown under the title on the topic's page.
								</SettingsSection.Help>
								<SettingsSection.Control>
									<TextArea
										id="topic-description"
										name="description"
										rows={6}
										defaultValue={values.description}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<CollectionRows values={values} />
							<SettingsSection.Footer>
								<SettingsSection.Save>
									{`${editing ? "Save" : "Create"} ${TOPIC_TYPE_LABELS[values.type].toLowerCase()}`}
								</SettingsSection.Save>
							</SettingsSection.Footer>
						</SettingsSection.Form>
					</SettingsSection>
				</div>
			</CMSLayout>
		);
	};
}

/**
 * What the form's card says the topic is: a kind's fixed listing, a collection that gathers
 * what is filed in it, or a saved search.
 */
function sectionDescription(builtIn: boolean, collection: boolean): string {
	if (builtIn) {
		return "A kind's topic keeps its address and query; its title and description are yours.";
	}
	if (collection) return "A collection posts are filed in, and how its page introduces it.";
	return "The search the topic lists, and how its page introduces it.";
}

/** The query's help: fixed for a kind, defaulted for a new collection, else the search itself. */
function queryHelp(builtIn: boolean, collection: boolean, editing: boolean): string {
	if (builtIn) return "Fixed for a kind.";
	if (collection && !editing) return "Blank lists every post filed in it.";
	if (collection) return "Lists what is filed in it; widen it to gather more.";
	return "The search the topic lists.";
}

/** Props accepted by {@link TypePicker}. */
interface TypePickerProps {
	current: TopicViewModel.Type;
	/** The prefilled query, which every type's link keeps. */
	query: string;
}

/**
 * The type a new topic is created as, one link per type, so picking one reloads the form
 * with that type's fields and works without script.
 */
function TypePicker(handle: Handle<TypePickerProps>) {
	return () => {
		let { current, query } = handle.props;
		let types = Object.keys(TOPIC_TYPE_LABELS).filter((type): type is TopicViewModel.Type =>
			Object.hasOwn(TOPIC_TYPE_LABELS, type),
		);

		return (
			<FilterLinks aria-label="Topic type">
				{types.map((type) => {
					let search = new URLSearchParams({ type, ...(query ? { q: query } : {}) });
					return (
						<FilterLinks.Link
							key={type}
							href={`${routes.cms.topics.new.href()}?${search}`}
							current={type === current}
						>
							{TOPIC_TYPE_LABELS[type]}
						</FilterLinks.Link>
					);
				})}
			</FilterLinks>
		);
	};
}

/** Props accepted by {@link CollectionRows}. */
interface CollectionRowsProps {
	values: CMSTopicFormView.Values;
}

/**
 * The metadata rows of the topic's type: a notebook's folder, a story's cover and blurb, a
 * project's blueprint; a plain topic and a series have none.
 */
function CollectionRows(handle: Handle<CollectionRowsProps>) {
	return () => {
		let { values } = handle.props;

		if (values.type === "notebook") {
			return (
				<>
					<OptionRow
						name="color"
						label="Color"
						help="The folder's color on the shelf."
						options={NOTEBOOK_COLORS}
						value={values.color}
					/>
					<TextRow
						name="subject"
						label="Subject"
						help="Written on the label, when it differs from the title."
						value={values.subject}
					/>
					<TextRow
						name="sections"
						label="Sections"
						help="The folder's separators, one per line, in order."
						value={values.sections}
						rows={5}
					/>
				</>
			);
		}

		if (values.type === "story") {
			return (
				<>
					<TextRow
						name="cover"
						label="Cover"
						help="The cover image's URL, or a path on this site."
						value={values.cover}
					/>
					<TextRow
						name="synopsis"
						label="Synopsis"
						help="Markdown, the blurb on the back cover."
						value={values.synopsis}
						rows={6}
					/>
					<TextRow
						name="genres"
						label="Genres"
						help="Separate genres with commas."
						value={values.genres}
					/>
					<TextRow
						name="fandom"
						label="Fandom"
						help="The work a fanfiction belongs to; blank for an original story."
						value={values.fandom}
					/>
					<OptionRow
						name="story_status"
						label="Status"
						help="Whether more chapters are coming."
						options={STORY_STATUSES}
						value={values.story_status}
					/>
				</>
			);
		}

		if (values.type === "project") {
			return (
				<>
					<OptionRow
						name="project_kind"
						label="Kind"
						help="What the project is, which picks its blueprint."
						options={PROJECT_KINDS}
						value={values.project_kind}
					/>
					<OptionRow
						name="project_status"
						label="Status"
						help="An archived project moves to the Attic."
						options={PROJECT_STATUSES}
						value={values.project_status}
					/>
					<TextRow
						name="logo"
						label="Logo"
						help="The logo's URL, or a path on this site."
						value={values.logo}
					/>
					<TextRow
						name="repository"
						label="Repository"
						help="Where its code lives."
						value={values.repository}
						url
					/>
					<TextRow
						name="website"
						label="Website"
						help="Where it is used or documented."
						value={values.website}
						url
					/>
				</>
			);
		}

		return null;
	};
}

/** Props accepted by {@link OptionRow}. */
interface OptionRowProps {
	/** The field's name; its id is the name prefixed with `topic-`. */
	name: string;
	label: string;
	help: string;
	options: ReadonlyArray<string>;
	value: string;
}

/** One metadata row choosing among a fixed list, each option shown as stored. */
function OptionRow(handle: Handle<OptionRowProps>) {
	return () => {
		let { help, label, name, options, value } = handle.props;
		let id = `topic-${name.replaceAll("_", "-")}`;

		return (
			<SettingsSection.Row>
				<SettingsSection.Label for={id}>{label}</SettingsSection.Label>
				<SettingsSection.Help>{help}</SettingsSection.Help>
				<SettingsSection.Control>
					<Select id={id} name={name}>
						{options.map((option) => (
							<Select.Option key={option} value={option} selected={option === value}>
								{option}
							</Select.Option>
						))}
					</Select>
				</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}

/** Props accepted by {@link TextRow}. */
interface TextRowProps {
	/** The field's name; its id is the name prefixed with `topic-`. */
	name: string;
	label: string;
	help: string;
	value: string;
	/** Draws a multi-line field of this many rows, stacked under its label. */
	rows?: number;
	/** Draws an http(s) address field. */
	url?: boolean;
}

/** One metadata row of free text, a URL, or several lines. */
function TextRow(handle: Handle<TextRowProps>) {
	return () => {
		let { help, label, name, rows, url, value } = handle.props;
		let id = `topic-${name.replaceAll("_", "-")}`;

		return (
			<SettingsSection.Row layout={rows === undefined ? undefined : "stacked"}>
				<SettingsSection.Label for={id}>{label}</SettingsSection.Label>
				<SettingsSection.Help>{help}</SettingsSection.Help>
				<SettingsSection.Control>
					{iife(() => {
						if (rows !== undefined) {
							return <TextArea id={id} name={name} rows={rows} defaultValue={value} />;
						}
						if (url) {
							return (
								<Input id={id} name={name} type="url" defaultValue={value} autoComplete="off" />
							);
						}
						return (
							<Input id={id} name={name} type="text" defaultValue={value} autoComplete="off" />
						);
					})}
				</SettingsSection.Control>
			</SettingsSection.Row>
		);
	};
}
