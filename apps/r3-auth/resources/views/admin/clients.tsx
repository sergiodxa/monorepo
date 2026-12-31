/**
 * The registered-clients listing: one page of apps, newest first, each row opening the
 * client and carrying the edit and confirmed deletion the viewer may take.
 *
 * @author [Sergio Xalambrí](https://sergiodxa.com)
 * @copyright Sergio Xalambrí 2026
 */

import type { Handle } from "remix/component";

import { AppWindowIcon } from "@sdxc/icons";
import { Badge, Logo } from "@sdxc/ui";
import { Empty, SettingsSection, Table } from "@sdxc/ui/app";

import type { AdminView } from "~/app/http/view-models/admin";

import FallbackImage from "~/resources/components/fallback-image";
import { PAGE_TITLE_ID } from "~/resources/layouts/area";
import { ConfirmDialog } from "~/resources/views/admin/confirm-dialog";
import { NewClientLink } from "~/resources/views/admin/page-actions";
import ListPagination from "~/resources/views/admin/pagination";
import RecordCell, { WideCell, WideColumn } from "~/resources/views/admin/record-cell";

namespace ClientsView {
	/** Every string this page shows, supplied by the caller. */
	export interface Labels {
		empty: { title: string; description: string };
		create: string;
		columns: { name: string; createdAt: string; actions: string };
		actions: { edit: string; delete: string; more: string };
		/** Badge on a client this server manages itself. */
		readOnly: string;
	}

	/** A client with the confirmation naming it, so a person confirms against the one they picked. */
	export interface Row extends AdminView.ClientRow {
		confirmation: ConfirmDialog.Copy;
	}

	export interface Props {
		labels: Labels;
		createHref: string;
		clients: Row[];
		pagination: AdminView.Pagination;
	}
}

/** Renders the paginated client list with the per-row actions the viewer may take. */
export default function ClientsView(handle: Handle<ClientsView.Props>) {
	return () => {
		let { labels, clients, pagination, createHref } = handle.props;

		if (clients.length === 0) {
			return (
				<Empty kind="first-run">
					<Empty.Icon>
						<AppWindowIcon size={20} />
					</Empty.Icon>
					<Empty.Title>{labels.empty.title}</Empty.Title>
					<Empty.Description>{labels.empty.description}</Empty.Description>
					<Empty.Action>
						<NewClientLink href={createHref} label={labels.create} />
					</Empty.Action>
				</Empty>
			);
		}

		return (
			<>
				<SettingsSection save="none" aria-labelledby={PAGE_TITLE_ID}>
					<SettingsSection.Card>
						<Table.Container>
							<Table aria-labelledby={PAGE_TITLE_ID} density="comfortable">
								<Table.Header>
									<Table.Row>
										<Table.Column>{labels.columns.name}</Table.Column>
										<WideColumn kind="date">{labels.columns.createdAt}</WideColumn>
										<Table.ActionsColumn label={labels.columns.actions} />
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{clients.map((client) => (
										<Table.Row key={client.id}>
											<RecordCell
												href={client.href}
												name={client.name}
												detail={client.redirectUri}
												media={
													<Logo>
														{client.logoUrl && <FallbackImage whole src={client.logoUrl} />}
														<Logo.Fallback aria-hidden="true">
															{client.name.charAt(0).toUpperCase()}
														</Logo.Fallback>
													</Logo>
												}
											>
												{!client.actions.update && (
													<Badge color="neutral" variant="secondary">
														{labels.readOnly}
													</Badge>
												)}
											</RecordCell>
											<WideCell kind="date">{client.createdAt}</WideCell>
											{client.actions.update || client.actions.delete ? (
												<Table.Actions overflowLabel={labels.actions.more}>
													{client.actions.update && (
														<Table.Action href={client.editHref}>
															{labels.actions.edit}
														</Table.Action>
													)}
													{client.actions.delete && (
														<Table.Action
															danger
															commandfor={`delete-client-${client.id}`}
															command="show-modal"
														>
															{labels.actions.delete}
														</Table.Action>
													)}
												</Table.Actions>
											) : (
												<Table.Cell />
											)}
										</Table.Row>
									))}
								</Table.Body>
							</Table>
						</Table.Container>
					</SettingsSection.Card>
					<ListPagination pagination={pagination} />
				</SettingsSection>

				{clients
					.filter((client) => client.actions.delete)
					.map((client) => (
						<ConfirmDialog
							key={client.id}
							id={`delete-client-${client.id}`}
							copy={client.confirmation}
							fields={{ intent: "delete", clientId: client.id }}
						/>
					))}
			</>
		);
	};
}
