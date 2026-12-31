/**
 * The team's status pages. Each row opens the page's settings, links its public address, and says how many
 * services it reports on and who can see it, so a page left private or empty stands out before it is
 * shared.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { I18n } from "@sdxc/i18n";
import type { Handle } from "remix/component";

import { ExternalLinkIcon, FileTextIcon, PlusIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { hover } from "@sdxc/u/state";
import { font, textDecoration } from "@sdxc/u/typography";
import { LinkButton } from "@sdxc/ui";
import { Empty, Table } from "@sdxc/ui/app";

import type { SelectStatusPage } from "~/database/schema";

import ClippedText from "~/resources/components/clipped-text";
import RecordName from "~/resources/components/record-name";
import { hugWhenNarrow, wideOnly } from "~/resources/views/shared/narrow-table";
import routes from "~/routes/web";

export namespace StatusPageListView {
	export interface Props {
		/** Every status page of the team, in the order to list them. */
		pages: SelectStatusPage[];
		/** How many services each page reports on, by page id; a missing page reports on none. */
		countsByPageId: ReadonlyMap<string, number>;
		team: { slug: string };
		intl: I18n;
		locale: string;
	}
}

/** Renders the table, or what a status page is for when the team has none. */
export default function StatusPageListView(handle: Handle<StatusPageListView.Props>) {
	return () => {
		let { pages, countsByPageId, team, intl, locale } = handle.props;
		let newHref = routes.app.team.statusPages.new.href({ team: team.slug });

		return pages.length === 0 ? (
			<Empty kind="first-run">
				<Empty.Icon>
					<FileTextIcon size={24} strokeWidth={1.5} />
				</Empty.Icon>
				<Empty.Title>{intl.t("page.statusPages.empty.title")}</Empty.Title>
				<Empty.Description>{intl.t("page.statusPages.empty.description")}</Empty.Description>
				<Empty.Action>
					<LinkButton href={newHref}>
						<PlusIcon size={16} strokeWidth={1.5} />
						{intl.t("page.statusPages.empty.cta")}
					</LinkButton>
				</Empty.Action>
			</Empty>
		) : (
			<Table.Container>
				<Table aria-label={intl.t("page.statusPages.table.label")}>
					<Table.Header>
						<Table.Row>
							<Table.Column>{intl.t("page.statusPages.table.columns.name")}</Table.Column>
							<Table.Column mix={[wideOnly()]}>
								{intl.t("page.statusPages.table.columns.slug")}
							</Table.Column>
							<Table.Column numeric mix={[wideOnly()]}>
								{intl.t("page.statusPages.table.columns.services")}
							</Table.Column>
							<Table.Column mix={[hugWhenNarrow()]}>
								{intl.t("page.statusPages.table.columns.visibility")}
							</Table.Column>
							<Table.ActionsColumn label={intl.t("page.statusPages.table.columns.actions")} />
						</Table.Row>
					</Table.Header>
					<Table.Body>
						{pages.map((page) => {
							let editHref = routes.app.team.statusPages.edit.href({
								team: team.slug,
								statusPageId: page.id,
							});
							let publicHref = routes.statusPage.href({ slug: page.slug });

							return (
								<Table.Row key={page.id}>
									<Table.Cell>
										<Table.RowLink href={editHref}>
											<RecordName text={page.name} />
										</Table.RowLink>
									</Table.Cell>
									<Table.Cell mix={[wideOnly()]}>
										<a
											href={publicHref}
											target="_blank"
											rel="noreferrer"
											mix={[
												font("mono"),
												fg("neutral.muted"),
												textDecoration("none"),
												hover(textDecoration("underline")),
											]}
										>
											<ClippedText text={`/status/${page.slug}`} />
										</a>
									</Table.Cell>
									<Table.NumberCell
										mix={[wideOnly()]}
										value={countsByPageId.get(page.id) ?? 0}
										locale={locale}
									/>
									<Table.StatusCell
										mix={[hugWhenNarrow()]}
										color={page.is_public ? "success" : "neutral"}
									>
										{page.is_public
											? intl.t("page.statusPages.table.visibility.public")
											: intl.t("page.statusPages.table.visibility.private")}
									</Table.StatusCell>
									<Table.Actions>
										<LinkButton
											href={publicHref}
											target="_blank"
											rel="noreferrer"
											size="sm"
											variant="ghost"
											color="neutral"
										>
											<ExternalLinkIcon size={14} strokeWidth={1.5} />
											{intl.t("page.statusPages.table.actions.view")}
										</LinkButton>
										<LinkButton href={editHref} size="sm" variant="ghost" color="neutral">
											{intl.t("page.statusPages.table.actions.edit")}
										</LinkButton>
									</Table.Actions>
								</Table.Row>
							);
						})}
					</Table.Body>
				</Table>
			</Table.Container>
		);
	};
}
