/**
 * The registered-users listing: one page of accounts with name, address and role, each row
 * opening the account. Deleting one happens on its own page, where what it takes away is
 * visible.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { DocumentAssets } from "@sdxc/assets-middleware";
import type { Handle } from "remix/component";

import { UsersIcon } from "@sdxc/icons";
import { fg } from "@sdxc/u/color";
import { m } from "@sdxc/u/size";
import { text } from "@sdxc/u/typography";
import { Avatar, Badge, LinkButton, Text } from "@sdxc/ui";
import { Empty, FilterBar, SettingsSection, Table } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";

import FallbackImage from "~/resources/components/fallback-image";
import AdminLayout from "~/resources/layouts/admin";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import ListPagination from "~/resources/views/admin/pagination";
import RecordCell, { WideCell, WideColumn } from "~/resources/views/admin/record-cell";

namespace SubjectsView {
	export interface Labels {
		empty: { title: string; description: string };
		columns: { name: string; username: string; createdAt: string; actions: string };
		actions: { edit: string; more: string };
		/** Badge on an account that can open this area. */
		admin: string;
	}

	/** The search above the list, filled from the page's address. */
	export interface Search {
		url: URL;
		locale: string;
		label: string;
		placeholder: string;
		clear: string;
		/** Where everyone is listed again, or `null` while nothing is searched. */
		clearHref: string | null;
		/** How many people were found, or `null` while nothing is searched. */
		status: string | null;
	}

	export interface Props {
		chrome: AdminView.Chrome;
		/** The request's document assets. */
		assets: DocumentAssets;
		labels: Labels;
		search: Search;
		subjects: AdminView.SubjectRow[];
		pagination: AdminView.Pagination;
	}
}

/** Renders the paginated account list, badging only the admins among it. */
export default function SubjectsView(handle: Handle<SubjectsView.Props>) {
	return () => {
		let { chrome, assets, labels, search, subjects, pagination } = handle.props;

		return (
			<AdminLayout chrome={chrome} assets={assets}>
				<FilterBar id="users" url={search.url} locale={search.locale}>
					<FilterBar.Toolbar aria-label={search.label}>
						<FilterBar.Search aria-label={search.label} placeholder={search.placeholder} />
						{search.status && (
							<Text mix={[m(0), text("sm"), fg("neutral.muted")]}>{search.status}</Text>
						)}
					</FilterBar.Toolbar>
				</FilterBar>
				{subjects.length === 0 ? (
					<Empty>
						<Empty.Icon>
							<UsersIcon size={20} />
						</Empty.Icon>
						<Empty.Title>{labels.empty.title}</Empty.Title>
						<Empty.Description>{labels.empty.description}</Empty.Description>
						{search.clearHref && (
							<Empty.Action>
								<LinkButton href={search.clearHref} color="neutral" variant="surface" size="sm">
									{search.clear}
								</LinkButton>
							</Empty.Action>
						)}
					</Empty>
				) : (
					<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
						<SettingsSection.Card>
							<Table.Container>
								<Table aria-labelledby={PAGE_TITLE_ID} density="comfortable">
									<Table.Header>
										<Table.Row>
											<Table.Column>{labels.columns.name}</Table.Column>
											<WideColumn kind="username">{labels.columns.username}</WideColumn>
											<WideColumn kind="date">{labels.columns.createdAt}</WideColumn>
											<Table.ActionsColumn label={labels.columns.actions} />
										</Table.Row>
									</Table.Header>
									<Table.Body>
										{subjects.map((subject) => (
											<Table.Row key={subject.id}>
												<RecordCell
													href={subject.href}
													name={subject.displayName}
													detail={subject.emailAddress}
													media={
														<Avatar>
															<FallbackImage src={subject.avatar} />
															<Avatar.Fallback aria-hidden="true">{subject.letter}</Avatar.Fallback>
														</Avatar>
													}
												>
													{subject.role === "admin" && (
														<Badge color="brand" variant="secondary">
															{labels.admin}
														</Badge>
													)}
												</RecordCell>
												<WideCell kind="username">{`@${subject.username}`}</WideCell>
												<WideCell kind="date">{subject.createdAt}</WideCell>
												<Table.Actions overflowLabel={labels.actions.more}>
													<Table.Action href={subject.editHref}>{labels.actions.edit}</Table.Action>
												</Table.Actions>
											</Table.Row>
										))}
									</Table.Body>
								</Table>
							</Table.Container>
						</SettingsSection.Card>
						<ListPagination pagination={pagination} />
					</SettingsSection>
				)}
			</AdminLayout>
		);
	};
}
