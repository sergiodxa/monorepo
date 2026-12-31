/**
 * Views for managing glossary terms in the CMS. `CMSGlossaryIndexView` lists every term with
 * its anchor on the public glossary and the start of its definition, and
 * `CMSGlossaryActionView` is the plain form page that creates or edits one.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";

import { ExternalLinkIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { raw } from "@sdxc/u/general";
import { vstack } from "@sdxc/u/layout";
import { font, text, truncate, weight } from "@sdxc/u/typography";
import { Input, LinkButton, TextArea } from "@sdxc/ui";
import { PageHeader } from "@sdxc/ui/app/page-header";
import { SettingsSection } from "@sdxc/ui/app/settings-section";
import { Table } from "@sdxc/ui/app/table";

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
} from "~/resources/views/cms/list";
import routes from "~/routes/web";

/**
 * Type contracts for the glossary index screen.
 */
export namespace CMSGlossaryIndexView {
	/**
	 * One glossary entry shown in the index table.
	 */
	export interface Item {
		id: string;
		term: string;
		slug: string;
		/** The Markdown definition, which the row shows the start of. */
		definition: string;
		/** When the term was added, as an ISO string. */
		createdAt: string;
		href: string;
		/** The term's anchor on the public glossary page. */
		publicHref: string;
		deleteAction: string;
	}

	/**
	 * Data required to render the glossary index screen.
	 */
	export interface Props {
		/** The page's address, which carries the list's tab, search, sort and page. */
		url: URL;
		items: Array<Item>;
	}
}

/**
 * Type contracts for the glossary create and edit screen.
 */
export namespace CMSGlossaryActionView {
	/**
	 * Editable glossary field values bound to the form inputs.
	 */
	export interface FormValues {
		term: string;
		title: string;
		slug: string;
		definition: string;
	}

	/**
	 * Data required to render the glossary create or edit form.
	 */
	export interface Props {
		title: string;
		description: string;
		mode: "new" | "edit";
		action: string;
		submitLabel: string;
		deleteAction?: string;
		/** The term's anchor on the public glossary page, once it is saved. */
		publicHref?: string;
		values: FormValues;
	}
}

/** The filter bar's id, whose search field `/` focuses. */
const FILTER_ID = "glossary-filters";

/** Hides a secondary column when the content pane is narrow. */
function secondary() {
	return raw({ "@container ui-app-content (max-width: 40rem)": { display: "none" } });
}

/**
 * Lists every term, newest first; the search reads the term, slug and definition, and lives in
 * the address with the sort, so a filtered list is a link.
 */
export function CMSGlossaryIndexView() {
	return ({ model, assets }: { model: CMSGlossaryIndexView.Props; assets: DocumentAssets }) => {
		let query = readListQuery(model.url);
		let searched = model.items.filter((item) =>
			matchesSearch(query.q, item.term, item.slug, item.definition),
		);
		let sorted = sortRows(searched, query.sort, {
			title: (item) => item.term,
			date: (item) => item.createdAt,
		});
		let page = pageOf(sorted, query);
		let newTerm = (
			<LinkButton href={routes.cms.glossary.new.href()} color="brand" size="sm">
				New term
			</LinkButton>
		);

		return (
			<CMSLayout assets={assets} title="Glossary" activePath={routes.cms.glossary.index.href()}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Title>Glossary</PageHeader.Title>
						<PageHeader.Actions>{newTerm}</PageHeader.Actions>
						<PageHeader.Description>
							Terms the posts use, each with an anchor on the public glossary.
						</PageHeader.Description>
					</PageHeader>
					<CmsFilterBar
						id={FILTER_ID}
						url={query.url}
						search={{ label: "Search terms", placeholder: "Search by term or definition…" }}
						sort={SORT_OPTIONS}
					/>
					{page.rows.length === 0 ? (
						<ListEmpty
							query={query}
							noun="terms"
							firstRun={model.items.length === 0}
							action={newTerm}
						/>
					) : (
						<>
							<div id="glossary-table">
								<Table.Container>
									<ListKeys filterBar={FILTER_ID} />
									<Table aria-label="Glossary" density="comfortable">
										<Table.Header>
											<Table.Row>
												<Table.Column>Term</Table.Column>
												<Table.Column mix={[secondary()]}>Definition</Table.Column>
												<Table.ActionsColumn label="Actions" />
											</Table.Row>
										</Table.Header>
										<Table.Body>
											{page.rows.map((item) => (
												<Table.Row key={item.id}>
													<Table.Cell mix={[raw({ maxInlineSize: "min(20rem, 40cqi)" })]}>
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
																{item.term}
															</Table.RowLink>
															<span
																mix={[text("xs"), font("mono"), fg("neutral.muted"), truncate()]}
															>
																#{item.slug}
															</span>
														</span>
													</Table.Cell>
													<TextCell
														value={item.definition}
														maxInlineSize="28rem"
														hideBelow="40rem"
													/>
													<Table.Actions>
														<LinkButton href={item.href} variant="ghost" color="neutral" size="sm">
															Edit
														</LinkButton>
														<LinkButton
															href={item.publicHref}
															variant="ghost"
															color="neutral"
															size="sm"
														>
															View
														</LinkButton>
														<DeleteAction
															id={`term-${item.id}`}
															name={item.term}
															noun="term"
															action={item.deleteAction}
														/>
													</Table.Actions>
												</Table.Row>
											))}
										</Table.Body>
									</Table>
								</Table.Container>
							</div>
							<CmsPagination target="glossary-table" pagination={page.pagination} />
						</>
					)}
				</div>
			</CMSLayout>
		);
	};
}

/**
 * The page that creates or edits a term: a header with View and Delete, then one card of
 * fields. The slug is fixed once saved, so the term's anchor keeps working; Delete's confirm
 * sits in the header, outside the card's form, since forms cannot nest.
 */
export function CMSGlossaryActionView() {
	return ({ model, assets }: { model: CMSGlossaryActionView.Props; assets: DocumentAssets }) => {
		let { action, deleteAction, description, mode, publicHref, submitLabel, title, values } = model;
		let editing = mode === "edit";

		return (
			<CMSLayout assets={assets} title={title} activePath={routes.cms.glossary.index.href()}>
				<div mix={[vstack({ gap: 4, align: "stretch" })]}>
					<PageHeader>
						<PageHeader.Crumbs aria-label="Breadcrumb">
							<PageHeader.Crumb href={routes.cms.glossary.index.href()}>Glossary</PageHeader.Crumb>
							<PageHeader.Crumb current>{title}</PageHeader.Crumb>
						</PageHeader.Crumbs>
						<PageHeader.Parent href={routes.cms.glossary.index.href()}>Glossary</PageHeader.Parent>
						<PageHeader.Title>{title}</PageHeader.Title>
						<PageHeader.Description>{description}</PageHeader.Description>
						<PageHeader.Actions>
							{publicHref && editing ? (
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
							) : null}
							{deleteAction && editing ? (
								<DeleteAction
									id="term"
									name={values.term}
									noun="term"
									action={deleteAction}
									prominent
								/>
							) : null}
						</PageHeader.Actions>
					</PageHeader>
					<SettingsSection>
						<SettingsSection.Header>
							<SettingsSection.Title>Term</SettingsSection.Title>
							<SettingsSection.Description>
								The term as posts use it, and the definition the glossary shows.
							</SettingsSection.Description>
						</SettingsSection.Header>
						<SettingsSection.Form action={action}>
							{editing ? <input type="hidden" name="_method" value="PUT" /> : null}
							<SettingsSection.Row>
								<SettingsSection.Label for="glossary-term">Term</SettingsSection.Label>
								<SettingsSection.Control>
									<Input
										id="glossary-term"
										name="term"
										defaultValue={values.term}
										autoComplete="off"
										required
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="glossary-title">Title</SettingsSection.Label>
								<SettingsSection.Help>
									A longer name, such as what an acronym stands for.
								</SettingsSection.Help>
								<SettingsSection.Control>
									<Input
										id="glossary-title"
										name="title"
										defaultValue={values.title}
										autoComplete="off"
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row>
								<SettingsSection.Label for="glossary-slug">Slug</SettingsSection.Label>
								<SettingsSection.Help>
									{editing
										? "Fixed once saved, so links to the term keep working."
										: "The term's anchor on the glossary page."}
								</SettingsSection.Help>
								<SettingsSection.Control>
									<Input
										id="glossary-slug"
										name="slug"
										defaultValue={values.slug}
										autoComplete="off"
										required
										readOnly={editing}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Row layout="stacked">
								<SettingsSection.Label for="glossary-definition">Definition</SettingsSection.Label>
								<SettingsSection.Help>Markdown.</SettingsSection.Help>
								<SettingsSection.Control>
									<TextArea
										id="glossary-definition"
										name="definition"
										rows={8}
										required
										defaultValue={values.definition}
									/>
								</SettingsSection.Control>
							</SettingsSection.Row>
							<SettingsSection.Footer>
								<SettingsSection.Save>{submitLabel}</SettingsSection.Save>
							</SettingsSection.Footer>
						</SettingsSection.Form>
					</SettingsSection>
				</div>
			</CMSLayout>
		);
	};
}
